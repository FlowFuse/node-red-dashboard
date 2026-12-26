const statestore = require('../store/state.js')
const { appendTopic } = require('../utils/index.js')

// same set as hasExtraProps in ui_base
const CONTROL_PROPS = ['ui_update', 'class', 'visible', 'enabled']

// say which message or client this is, not what the button should do
const IGNORED_PROPS = ['_msgid', '_client']

function isControlOnly (msg) {
    const keys = Object.keys(msg).filter(key => msg[key] !== undefined && !IGNORED_PROPS.includes(key))
    return keys.length > 0 && keys.every(key => CONTROL_PROPS.includes(key))
}

module.exports = function (RED) {
    function ButtonNode (config) {
        // create node in Node-RED
        RED.nodes.createNode(this, config)
        const node = this

        // which group are we rendering this widget
        const group = RED.nodes.getNode(config.group)

        // backward compatability
        if (typeof config.enableClick === 'undefined') {
            config.enableClick = true
        }

        const beforeSend = async function (msg) {
            const updates = msg.ui_update

            if (updates) {
                // dynamic properties
                if (typeof updates.label !== 'undefined') {
                    // dynamically set "label" property
                    statestore.set(group.getBase(), node, msg, 'label', updates.label)
                }
                if (typeof updates.icon !== 'undefined') {
                    // dynamically set "icon" property
                    statestore.set(group.getBase(), node, msg, 'icon', updates.icon)
                }
                if (typeof updates.iconPosition !== 'undefined') {
                    // dynamically set "iconPosition" property
                    statestore.set(group.getBase(), node, msg, 'iconPosition', updates.iconPosition)
                }
                if (typeof updates.buttonColor !== 'undefined') {
                    // dynamically set "buttonColor" property
                    statestore.set(group.getBase(), node, msg, 'buttonColor', updates.buttonColor)
                }
                if (typeof updates.textColor !== 'undefined') {
                    // dynamically set "textColor" property
                    statestore.set(group.getBase(), node, msg, 'textColor', updates.textColor)
                }
                if (typeof updates.iconColor !== 'undefined') {
                    // dynamically set "iconColor" property
                    statestore.set(group.getBase(), node, msg, 'iconColor', updates.iconColor)
                }
            }

            // a control-only message is not a click, so leave the payload unset
            if (isControlOnly(msg)) {
                return msg
            }

            let error = null
            let payload = null
            let payloadType = null

            msg._event = msg._event || { type: 'inject' }

            switch (msg._event.type) {
            case 'pointerup':
                payload = config.pointerupPayload
                payloadType = config.pointerupPayloadType
                break
            case 'pointerdown':
                payload = config.pointerdownPayload
                payloadType = config.pointerdownPayloadType
                break
            case 'click':
                payload = config.payload
                payloadType = config.payloadType
                break
            case 'inject':
                payload = config.payload
                payloadType = config.payloadType
                break
            default:
                payload = config.payload
                payloadType = config.payloadType
                break
            }

            if (payloadType === 'navigate' || payloadType === 'popup' || payloadType === 'modal') {
                // the UI performs the action, the msg reports where it went
                const target = RED.nodes.getNode(payload)
                payload = target ? target.name : (payload || '').replace(/^_/, '')
            } else if (payloadType === 'flow' || payloadType === 'global') {
                try {
                    const parts = RED.util.normalisePropertyExpression(payload)
                    if (parts.length === 0) {
                        throw new Error()
                    }
                    payload = RED.util.evaluateNodeProperty(payload, payloadType, node)
                } catch (err) {
                    node.warn('Invalid payload property expression - defaulting to node id')
                    payload = node.id
                    payloadType = 'str'
                }
            } else if (payloadType === 'date') {
                payload = RED.util.evaluateNodeProperty(payload, payloadType, node)
            } else if (payloadType === 'num') {
                payload = Number(payload)
            } else {
                try {
                    payload = RED.util.evaluateNodeProperty(payload, payloadType, node)
                } catch (err) {
                    error = err
                    if (payloadType === 'bin') {
                        node.error('Badly formatted buffer')
                    } else {
                        node.error(err, payload)
                    }
                }
            }
            msg.payload = payload

            if (!error) {
                return msg
            } else {
                node.error(error)
                return null
            }
        }

        const evts = {
            onAction: true,
            beforeSend,
            onInput: async function (msg) {
                if (config.emulateClick && config.enableClick && !isControlOnly(msg)) {
                    msg = await beforeSend(msg)

                    if (config.topic || config.topicType) {
                        msg = await appendTopic(RED, config, node, msg)
                    }

                    node.send(msg)
                }
            }
        }

        // inform the dashboard UI that we are adding this node
        if (group) {
            group.register(node, config, evts)
        } else {
            node.error('No group configured')
        }
    }

    RED.nodes.registerType('ui-button', ButtonNode)
}
