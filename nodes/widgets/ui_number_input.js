const datastore = require('../store/data.js')
const statestore = require('../store/state.js')
const { appendTopic } = require('../utils/index.js')

module.exports = function (RED) {
    function NumberInputNode (config) {
        const node = this

        // Handle in-place upgrade: set defaults for existing nodes
        if (config.delay === undefined) {
            config.delay = 0
            config.sendOnDelay = true
        }

        // Ensure delay is a valid number >= 0
        config.delay = Math.max(0, parseInt(config.delay, 10) || 0)

        // create node in Node-RED
        RED.nodes.createNode(this, config)

        // this ndoe need to store content/value from UI
        node.value = null

        // which group are we rendering this widget
        const group = RED.nodes.getNode(config.group)

        const evts = {
            onChange: true,
            beforeSend: async function (msg) {
                const updates = msg.ui_update
                if (updates) {
                    if (typeof updates.label !== 'undefined') {
                        // dynamically set "label" property
                        statestore.set(group.getBase(), node, msg, 'label', updates.label)
                    }
                    if (typeof updates.min !== 'undefined') {
                        // dynamically set "min" property
                        statestore.set(group.getBase(), node, msg, 'min', updates.min)
                    }
                    if (typeof updates.max !== 'undefined') {
                        // dynamically set "max" property
                        statestore.set(group.getBase(), node, msg, 'max', updates.max)
                    }
                    if (typeof updates.step !== 'undefined') {
                        // dynamically set "step" property
                        statestore.set(group.getBase(), node, msg, 'step', updates.step)
                    }
                    if (typeof updates.clearable !== 'undefined') {
                        // dynamically set "clearable" property
                        statestore.set(group.getBase(), node, msg, 'clearable', updates.clearable)
                    }
                    if (typeof updates.icon !== 'undefined') {
                        // dynamically set "icon" property
                        statestore.set(group.getBase(), node, msg, 'icon', updates.icon)
                    }
                    if (typeof updates.iconPosition !== 'undefined') {
                        // dynamically set "iconPosition" property
                        statestore.set(group.getBase(), node, msg, 'iconPosition', updates.iconPosition)
                    }
                    if (typeof updates.iconInnerPosition !== 'undefined') {
                        // dynamically set "iconInnerPosition" property
                        statestore.set(group.getBase(), node, msg, 'iconInnerPosition', updates.iconInnerPosition)
                    }
                    if (typeof updates.spinner !== 'undefined') {
                        // dynamically set "spinner" property
                        statestore.set(group.getBase(), node, msg, 'spinner', updates.spinner)
                    }
                }
                msg = await appendTopic(RED, config, node, msg)
                return msg
            },
            onInput: function (msg, send) {
                // store the latest msg passed to node
                datastore.save(group.getBase(), node, msg)
                // only send msg on if we have passthru enabled
                if (config.passthru) {
                    send(msg)
                }
            }
        }

        // inform the dashboard UI that we are adding this node
        if (group) {
            group.register(node, config, evts)
        } else {
            node.error('No group configured')
        }

        node.on('close', async function (done) {
            done()
        })
    }

    RED.nodes.registerType('ui-number-input', NumberInputNode)
}
