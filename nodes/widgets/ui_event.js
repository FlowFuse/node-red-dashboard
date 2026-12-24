const { addConnectionCredentials } = require('../utils/index.js')

module.exports = function (RED) {
    function EventNode (config) {
        const node = this

        RED.nodes.createNode(this, config)

        // which group are we rendering this widget
        const ui = RED.nodes.getNode(config.ui)

        const evts = {
            onSocket: {
                'ui-event': function (conn, id, msg) {
                    const wNode = RED.nodes.getNode(node.id)
                    if (!wNode) {
                        console.log('ui-event node not found', id)
                        return
                    }
                    // possible to send to all ui-event nodes,
                    // or just a specific one specified by id
                    if (id === node.id || id === 'all') {
                        // wrap execution in a try/catch to ensure we don't crash Node-RED
                        try {
                            msg = addConnectionCredentials(RED, msg, conn, ui)
                            wNode.send(msg)
                        } catch (error) {
                            wNode.error(error)
                        }
                    }
                }
            }
        }

        // inform the dashboard UI that we are adding this node
        if (ui) {
            ui?.register(null, null, node, config, evts)
        } else {
            node.error('No UI configured')
        }

        node.on('close', function (removed, done) {
            if (removed) {
                // handle node being removed
                ui?.deregister(null, null, node)
            }
            done()
        })
    }
    RED.nodes.registerType('ui-event', EventNode)
}
