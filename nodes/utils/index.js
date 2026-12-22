const fs = require('fs')
const { isIPv6 } = require('net')
const path = require('path')

function asyncEvaluateNodeProperty (RED, value, type, node, msg) {
    return new Promise(function (resolve, reject) {
        RED.util.evaluateNodeProperty(value, type, node, msg, function (e, r) {
            if (e) {
                reject(e)
            } else {
                resolve(r)
            }
        })
    })
}

async function appendTopic (RED, config, wNode, msg) {
    // Populate topic only when this node defines one. getTopic returns undefined
    // otherwise, and assigning that would erase a topic already on the message.
    const topic = await getTopic(RED, config, wNode, msg)
    if (topic !== undefined || !('topic' in msg)) {
        msg.topic = topic
    }

    return msg
}

async function getTopic (RED, config, wNode, msg) {
    // populate topic if the node specifies one
    let topic
    if (config.topic || config.topicType) {
        try {
            topic = await asyncEvaluateNodeProperty(RED, config.topic, config.topicType || 'str', wNode, msg) || ''
        } catch (_err) {
            // do nothing
            console.error(_err)
        }
    }

    return topic
}

function normalizeClientId (raw) {
    if (Array.isArray(raw)) { raw = raw[0] }
    return (raw === undefined || raw === null || raw === '') ? undefined : String(raw)
}

const CLIENT_TARGETS = {
    socketId: (conn) => conn.id,
    clientId: (conn) => conn._clientId
}

function clientTargets (msg) {
    return Object.entries(CLIENT_TARGETS)
        .map(([field, connValue]) => ({ value: normalizeClientId(msg?._client?.[field]), connValue }))
        .filter((target) => target.value !== undefined)
}

function isClientScoped (msg) {
    return clientTargets(msg).length > 0
}

function matchesClient (conn, msg) {
    return clientTargets(msg).every((target) => target.value === target.connValue(conn))
}

function getClientIp (RED, conn) {
    const header = RED.settings?.dashboard?.clientIpHeader || RED.settings?.ui?.clientIpHeader
    if (!header || typeof header !== 'string') {
        return conn.handshake?.address
    }
    let raw = conn.handshake?.headers?.[header.toLowerCase()]
    if (Array.isArray(raw)) {
        raw = raw[0]
    }
    const ip = String(raw ?? '').split(',')[0].trim()
    return ip || conn.handshake?.address
}

// msg properties that change how a widget is shown to every client
// (options is the older form of ui_update.options on ui-dropdown)
const CONTROL_PROPERTIES = ['ui_update', 'enabled', 'visible', 'class', 'options']

/**
 * Adds socket/client data to a msg payload, if enabled. Any _client the client sent is removed,
 * and so are the control properties: they set what every client is shown, so only the flow can
 * send them, never a client (even through the flow, e.g. a button wired to another widget).
 * @param {Object} RED - Node-RED runtime
 * @param {*} msg - the msg (or array of msgs)
 * @param {Socket} conn - the client's socket
 * @param {Object} config - the ui-base config
 * @param {Object} [options]
 * @param {boolean} [options.serverMsg] - msg was built by the server (e.g. the stored msg widget-change
 * starts from), so keep its control properties
 */
function addConnectionCredentials (RED, msg, conn, config, { serverMsg = false } = {}) {
    const addClientData = (item) => {
        // _client is only ever set here, so drop whatever the client sent
        delete item._client
        if (!serverMsg) {
            for (const key of CONTROL_PROPERTIES) {
                delete item[key]
            }
        }
        if (!config.includeClientData) {
            return item
        }
        item._client = {}
        RED.plugins.getByType('node-red-dashboard-2').forEach(plugin => {
            if (plugin.hooks?.onAddConnectionCredentials && item) {
                item = plugin.hooks.onAddConnectionCredentials(conn, item)
            }
        })
        item._client = {
            ...item._client,
            ...{
                socketId: conn.id,
                socketIp: getClientIp(RED, conn),
                clientId: normalizeClientId(conn.handshake?.query?.clientId)
            }
        }
        return item
    }

    // Handle arrays and nested arrays. send() takes at most an array of outputs,
    // each holding an array of messages, so nothing deeper is a message
    const processMsg = (data, depth = 0) => {
        if (Array.isArray(data)) {
            if (depth >= 2) {
                return data
            }
            return data.map(item => processMsg(item, depth + 1))
        } else if (typeof data === 'object' && data !== null) {
            return addClientData(data)
        }
        return data
    }

    return processMsg(msg)
}

function getThirdPartyWidgets (directory) {
    const contribs = {}
    const packagePath = path.join(directory, 'package.json')
    if (!fs.existsSync(packagePath)) {
        return contribs
    }
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'))
    const getWidgets = (packageJson) => {
        if (packageJson?.['node-red-dashboard-2']) {
            // loop over object of widgets & add to contribs object
            Object.entries(packageJson['node-red-dashboard-2'].widgets).forEach(([widgetName, widgetConfig]) => {
                contribs[widgetName] = {
                    package: packageJson.name,
                    name: widgetName,
                    src: widgetConfig.output,
                    path: path.resolve(directory),
                    component: widgetConfig.component
                }
            })
        }
    }
    if (packageJson?.['node-red-dashboard-2']) {
        // this _is_ a dashboard node! get its widgets.
        getWidgets(packageJson)
    } else if (packageJson && packageJson.dependencies) {
        // get widgets from dependencies of this package
        Object.entries(packageJson.dependencies)?.filter(([packageName, _packageVersion]) => {
            return packageName.includes('node-red-dashboard-2-')
        }).forEach(([packageName, _packageVersion]) => {
            const modulePath = path.join(directory, 'node_modules', packageName)
            const packagePath = path.join(modulePath, 'package.json')
            // get third party package.json
            const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'))
            if (packageJson?.['node-red-dashboard-2']) {
                getWidgets(packageJson)
            }
        })
    }
    return contribs
}

function getFlowsUrl (host, port, httpAdminRoot, scheme) {
    const hostname = isIPv6(host) ? `[${host}]` : host
    return scheme + (`${hostname}:${port}/${httpAdminRoot}flows`).replace('//', '/')
}

module.exports = {
    getFlowsUrl,
    asyncEvaluateNodeProperty,
    appendTopic,
    getTopic,
    addConnectionCredentials,
    normalizeClientId,
    isClientScoped,
    matchesClient,
    getThirdPartyWidgets
}
