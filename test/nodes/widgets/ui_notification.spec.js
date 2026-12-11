const fs = require('fs')
const path = require('path')
const vm = require('vm')

const helper = require('node-red-node-test-helper')
const should = require('should')

const statestore = require('../../../nodes/store/state.js')
const { testData1 } = require('../fixtures/index.js')
const { verifyFlowLoaded } = require('../utils.js')

const testFlow1 = testData1.flows
const nodeImports = testData1.getImports(null, ['ui_notification'])
const componentPath = path.join(__dirname, '../../../ui/src/widgets/ui-notification/UINotification.vue')

helper.init(require.resolve('node-red'))

// The countdown color is chosen inside the widget SFC. Load that script the way the
// dashboard runs it, with the same getProperty / updateDynamicProperty contract as main.mjs.
function loadNotificationComponent () {
    const src = fs.readFileSync(componentPath, 'utf8')
    const match = src.match(/<script>\n([\s\S]*?)\n<\/script>/)
    if (!match) {
        throw new Error('UINotification.vue has no options script')
    }
    const script = match[1]
        .replace("import DOMPurify from 'dompurify'\n", 'const DOMPurify = { sanitize: (value) => value }\n')
        .replace("import { mapState } from 'vuex'\n", 'const mapState = () => ({})\n')
        .replace('export default ', 'module.exports = ')
    const sandbox = { module: { exports: {} }, exports: {} }
    vm.runInNewContext(script, sandbox, { filename: componentPath })
    return sandbox.module.exports
}

function notificationContext (component, props, message) {
    const state = {}
    const ctx = {
        id: 'n1',
        props,
        state,
        messages: { n1: message || {} },
        getProperty (property) {
            const config = this.props ? this.props[property] : null
            const value = this.state[property]
            return this.state && property in this.state && value !== null ? value : config
        },
        updateDynamicProperty (property, value) {
            if (!property && typeof property !== 'string') {
                throw new Error('updateDynamicProperty requires a valid, string "property" argument')
            }
            if (typeof value !== 'undefined') {
                this.state[property] = value
            }
        }
    }
    Object.defineProperty(ctx, 'color', {
        get () {
            return component.computed.color.call(ctx)
        }
    })
    return ctx
}

describe('ui-notification progressColor', function () {
    const component = loadNotificationComponent()

    describe('countdown bar', function () {
        function barColor (props, message, updates) {
            const ctx = notificationContext(component, props, message)
            if (updates) {
                component.methods.onDynamicProperties.call(ctx, { ui_update: updates })
            }
            return component.computed.progressColor.call(ctx)
        }

        it('uses the theme primary color when no progress color is set', function () {
            barColor({ colorDefault: true }, { payload: 'Saved' }).should.equal('primary')
        })

        it('keeps an explicit msg.color when progressColor is absent', function () {
            barColor({ colorDefault: true }, { payload: 'Saved', color: 'orange' }).should.equal('orange')
        })

        it('uses the border color when the default color is turned off', function () {
            barColor({ colorDefault: false, color: '#112233' }, { payload: 'Saved' }).should.equal('#112233')
        })

        it('applies msg.ui_update.progressColor to the countdown bar', function () {
            const color = barColor(
                { colorDefault: true },
                { payload: 'Saved', color: 'orange' },
                { progressColor: '#ff00aa' }
            )
            color.should.equal('#ff00aa')
        })

        it('applies progressColor instead of the configured border color', function () {
            const color = barColor(
                { colorDefault: false, color: '#112233' },
                { payload: 'Saved' },
                { progressColor: '#00ffaa', color: '#abcdef' }
            )
            color.should.equal('#00ffaa')
        })
    })

    describe('node', function () {
        beforeEach(function (done) {
            helper.startServer(done)
        })

        afterEach(function (done) {
            statestore.reset('node-ui-notification')
            helper.unload()
            helper.stopServer(done)
        })

        const flow = [
            {
                id: 'helper-node',
                type: 'helper'
            },
            {
                id: 'node-ui-notification',
                type: 'ui-notification',
                z: 'tab-id',
                ui: 'config-ui-base',
                name: '',
                position: 'top right',
                colorDefault: true,
                color: '',
                displayTime: '3',
                showCountdown: true,
                outputs: 1,
                allowDismiss: true,
                dismissText: 'Close',
                allowConfirm: false,
                confirmText: 'Confirm',
                showInput: false,
                raw: false,
                className: '',
                x: 300,
                y: 200,
                wires: [['helper-node']]
            },
            ...testFlow1
        ]

        async function loadFlow () {
            await helper.load(nodeImports, flow)
            verifyFlowLoaded(helper, flow)
        }

        function push (msg) {
            const finished = new Promise((resolve) => {
                helper.getNode('helper-node').once('input', resolve)
            })
            helper.getNode('node-ui-notification').receive(msg)
            return finished
        }

        it('stores msg.ui_update.progressColor with the other dynamic properties', async function () {
            await loadFlow()
            await push({
                payload: 'Saved',
                ui_update: {
                    color: '#112233',
                    progressColor: '#ff00aa'
                }
            })
            statestore.getProperty('node-ui-notification', 'color').should.equal('#112233')
            should(statestore.getProperty('node-ui-notification', 'progressColor')).equal('#ff00aa')
        })

        it('leaves a stored progressColor in place when a later update omits it', async function () {
            await loadFlow()
            await push({ payload: 'Saved', ui_update: { progressColor: '#ff00aa' } })
            await push({ payload: 'Updated', ui_update: { color: '#112233' } })
            should(statestore.getProperty('node-ui-notification', 'progressColor')).equal('#ff00aa')
            statestore.getProperty('node-ui-notification', 'color').should.equal('#112233')
        })

        it('does not store progressColor when the property is absent', async function () {
            await loadFlow()
            await push({ payload: 'Saved', ui_update: { color: '#112233' } })
            should(statestore.getProperty('node-ui-notification', 'progressColor')).equal(undefined)
        })
    })
})
