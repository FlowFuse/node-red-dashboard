const fs = require('fs')
const path = require('path')
const vm = require('vm')

const helper = require('node-red-node-test-helper')
const should = require('should')

const statestore = require('../../../nodes/store/state.js')

// load test 1 standard test data (base, page, group, theme, switch)
const { testData1 } = require('../fixtures/index.js')
const { verifyFlowLoaded } = require('../utils.js')
const testFlow1 = testData1.flows
const nodeImports = testData1.getImports(null, ['ui_switch'])

helper.init(require.resolve('node-red'))

describe('ui-switch node', function () {
    beforeEach(function (done) {
        helper.startServer(done)
    })

    afterEach(function (done) {
        helper.unload()
        statestore.reset('node-ui-switch')
        helper.stopServer(done)
    })

    const flow = [
        {
            id: 'helper-node',
            type: 'helper'
        },
        {
            id: 'node-ui-switch',
            type: 'ui-switch',
            z: 'tab-id',
            name: '',
            label: 'UI Switch',
            group: 'config-ui-group',
            order: 0,
            width: '3',
            height: '1',
            passthru: true,
            topic: 'topic',
            topicType: 'str',
            style: '',
            className: '',
            onvalue: 'true',
            onvalueType: 'bool',
            onicon: '',
            oncolor: '',
            offvalue: 'false',
            offvalueType: 'bool',
            officon: '',
            offcolor: '',
            x: 410,
            y: 340,
            wires: [
                ['helper-node']
            ]
        },
        {
            id: 'helper-node-complete',
            type: 'helper'
        },
        {
            id: 'node-on-complete',
            type: 'complete',
            z: 'tab-id',
            name: '',
            scope: [
                'node-ui-switch'
            ],
            uncaught: false,
            x: 0,
            y: 0,
            wires: [
                ['helper-node-complete']
            ]
        },
        ...testFlow1
    ]

    it('should be loaded', async function () {
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)
        const n = helper.getNode('node-ui-switch')
        should(n).be.an.Object()
    })

    it('should be registered with the ui-base', async function () {
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        const base = helper.getNode('config-ui-base')
        should(base).be.an.Object()
        base.should.have.property('ui')
        base.ui.should.have.property('widgets')
        base.ui.widgets.has('node-ui-switch').should.be.true()
    })

    it('should set topic on any messages emitted from this node', async function () {
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        const sNode = helper.getNode('node-ui-switch')
        const hNode = helper.getNode('helper-node')
        hNode.on('input', (msg) => {
            // check the message passed to the next node contains the correct topic
            msg.should.have.property('topic', 'topic')
        })

        sNode.receive({ payload: true })
    })

    it('should set the value of the switch, if an input msg.payload matches the defined on value', async function () {
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        await new Promise((resolve, reject) => {
            const sNode = helper.getNode('node-ui-switch')
            const hNode = helper.getNode('helper-node')
            hNode.on('input', (msg) => {
                try {
                    sNode.getState().payload.should.equal(msg.payload)
                    resolve()
                } catch (err) {
                    reject(err)
                }
            })

            sNode.receive({
                payload: true
            })
        })
    })

    it('should set the value of the switch, if an input msg.payload matches the defined off value', async function () {
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)
        await new Promise((resolve, reject) => {
            const sNode = helper.getNode('node-ui-switch')
            const hNode = helper.getNode('helper-node')
            const helperAfterSwitch = helper.getNode('helper-node')
            hNode.on('input', (msg) => {
                // we need to be sure that the helperAfterSwitch node has run first
                setTimeout(() => {
                    try {
                        sNode.getState().payload.should.equal(msg.payload)
                        msgSent.should.be.true()
                        resolve()
                    } catch (err) {
                        reject(err)
                    }
                }, 20)
            })

            let msgSent = false
            helperAfterSwitch.on('input', (msg) => {
                msgSent = true
            })

            sNode.receive({
                payload: false
            })
        })
    })

    it('should not set the value of the switch, if an input msg.payload does not match the defined on/off value', async function () {
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        await new Promise((resolve, reject) => {
            const sNode = helper.getNode('node-ui-switch')
            const helperAfterSwitch = helper.getNode('helper-node')
            const helperAfterComplete = helper.getNode('helper-node-complete')
            helperAfterComplete.on('input', (msg) => {
                // we need to be sure that the helperAfterSwitch node has run first
                setTimeout(() => {
                    try {
                        sNode.warn.called.should.be.true()
                        msgSent.should.be.false()
                        resolve()
                    } catch (err) {
                        reject(err)
                    }
                }, 20)
            })

            let msgSent = false
            helperAfterSwitch.on('input', () => {
                msgSent = true
            })

            sNode.receive({
                payload: 'random'
            })
        })
    })

    it('should not send on msg if passthru is set to false', async function () {
        const flow2 = flow.map((node) => {
            return { ...node }
        })

        flow2[1].passthru = false

        await helper.load(nodeImports, flow2)
        verifyFlowLoaded(helper, flow2)

        await new Promise((resolve, reject) => {
            const sNode = helper.getNode('node-ui-switch')

            const helperAfterSwitch = helper.getNode('helper-node')
            const helperAfterComplete = helper.getNode('helper-node-complete')
            helperAfterComplete.on('input', (msg) => {
                try {
                    sNode.getState().payload.should.equal(msg.payload)
                    msgSent.should.be.false()
                    resolve()
                } catch (err) {
                    reject(err)
                }
            })

            let msgSent = false
            helperAfterSwitch.on('input', () => {
                msgSent = true
            })

            sNode.receive({
                payload: true
            })
        })
    })

    it('should not send on msg if passthru is disabled with msg.ui_update.passthru', async function () {
        await helper.load(nodeImports, flow)

        await new Promise((resolve, reject) => {
            const sNode = helper.getNode('node-ui-switch')

            let msgSent = false
            helper.getNode('helper-node').on('input', () => {
                msgSent = true
            })
            helper.getNode('helper-node-complete').on('input', () => {
                setTimeout(() => {
                    try {
                        msgSent.should.be.false()
                        resolve()
                    } catch (err) {
                        reject(err)
                    }
                }, 20)
            })

            sNode.receive({ payload: true, ui_update: { passthru: false } })
        })
    })

    it('should send on msg if passthru is enabled with msg.ui_update.passthru', async function () {
        const flow2 = flow.map((node) => {
            return node.id === 'node-ui-switch' ? { ...node, passthru: false } : { ...node }
        })
        await helper.load(nodeImports, flow2)

        await new Promise((resolve) => {
            helper.getNode('helper-node').on('input', () => resolve())
            helper.getNode('node-ui-switch').receive({ payload: true, ui_update: { passthru: true } })
        })
    })

    it('should honour msg.ui_update.decouple when the switch is clicked', async function () {
        const flow2 = flow.map((node) => {
            return node.id === 'node-ui-switch' ? { ...node, passthru: false, decouple: false } : { ...node }
        })
        await helper.load(nodeImports, flow2)

        const base = helper.getNode('config-ui-base')
        const sNode = helper.getNode('node-ui-switch')
        const widget = base.ui.widgets.get('node-ui-switch')

        const synced = []
        const origEmit = base.emit.bind(base)
        base.emit = (event, ...args) => {
            if (event === 'widget-sync:node-ui-switch') {
                synced.push(event)
            }
            return origEmit(event, ...args)
        }

        await widget.hooks.beforeSend({ ui_update: { decouple: true } })
        await widget.hooks.onChange.call(sNode, {}, true, { id: 'conn' }, 'node-ui-switch')

        // decoupled: the state only changes once the flow feeds it back, so nothing is synced to other clients
        synced.should.be.empty()
    })

    it('should preserve stored payload and msg.topic when receiving enable/disable messages (#622)', async function () {
        const flow2 = flow.map((node) => {
            return node.id === 'node-ui-switch'
                ? { ...node, passthru: false, topic: 'topic', topicType: 'msg' }
                : { ...node }
        })
        await helper.load(nodeImports, flow2)
        verifyFlowLoaded(helper, flow2)

        const base = helper.getNode('config-ui-base')
        const sNode = helper.getNode('node-ui-switch')
        const widget = base.ui.widgets.get('node-ui-switch')
        const complete = helper.getNode('helper-node-complete')
        const helperAfterSwitch = helper.getNode('helper-node')

        const waitComplete = (msg) => new Promise((resolve) => {
            complete.once('input', () => resolve())
            sNode.receive(msg)
        })

        await waitComplete({ payload: true, topic: 'my/switch' })
        sNode.getState().should.containEql({ payload: true, topic: 'my/switch' })

        await waitComplete({ enabled: false })
        statestore.getProperty('node-ui-switch', 'enabled').should.equal(false)
        sNode.getState().should.containEql({ payload: true, topic: 'my/switch' })

        await waitComplete({ enabled: true })
        statestore.getProperty('node-ui-switch', 'enabled').should.equal(true)
        sNode.getState().should.containEql({ payload: true, topic: 'my/switch' })

        // simulating a UI toggle reads stored state via datastore.get
        const emitted = await new Promise((resolve) => {
            helperAfterSwitch.once('input', (msg) => resolve(msg))
            widget.hooks.onChange.call(sNode, sNode.getState(), false, { id: 'conn' }, 'node-ui-switch')
        })
        emitted.should.containEql({ payload: false, topic: 'my/switch' })
    })

    it('should preserve stored payload and topic when control msg has explicit undefined payload and empty topic (#622)', async function () {
        const flow2 = flow.map((node) => {
            return node.id === 'node-ui-switch'
                ? { ...node, passthru: false, topic: 'topic', topicType: 'msg' }
                : { ...node }
        })
        await helper.load(nodeImports, flow2)
        verifyFlowLoaded(helper, flow2)

        const sNode = helper.getNode('node-ui-switch')
        const complete = helper.getNode('helper-node-complete')

        const waitComplete = (msg) => new Promise((resolve) => {
            complete.once('input', () => resolve())
            sNode.receive(msg)
        })

        await waitComplete({ payload: true, topic: 'my/switch' })
        await waitComplete({ enabled: false, payload: undefined, topic: '' })

        statestore.getProperty('node-ui-switch', 'enabled').should.equal(false)
        sNode.getState().should.containEql({ payload: true, topic: 'my/switch' })
    })

    it('should still forward msg.topic and configured str topic on payload messages with passthru enabled (#622)', async function () {
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        const sNode = helper.getNode('node-ui-switch')
        const helperAfterSwitch = helper.getNode('helper-node')

        const outStr = await new Promise((resolve) => {
            helperAfterSwitch.once('input', (msg) => resolve(msg))
            sNode.receive({ payload: true })
        })
        outStr.should.containEql({ payload: true, topic: 'topic' })

        helper.unload()
        const flowMsgTopic = flow.map((node) => {
            return node.id === 'node-ui-switch'
                ? { ...node, passthru: true, topic: 'topic', topicType: 'msg' }
                : { ...node }
        })
        await helper.load(nodeImports, flowMsgTopic)
        const outMsg = await new Promise((resolve) => {
            helper.getNode('helper-node').once('input', (msg) => resolve(msg))
            helper.getNode('node-ui-switch').receive({ payload: true, topic: 'my/switch' })
        })
        outMsg.should.containEql({ payload: true, topic: 'my/switch' })
    })

    it('should preserve topic, state, and omit enabled on UI click across disable/enable with passthru=true and custom On/Off values (#622)', async function () {
        const flowComment3 = flow.map((node) => {
            return node.id === 'node-ui-switch'
                ? {
                    ...node,
                    passthru: true,
                    decouple: false,
                    topic: 'topic',
                    topicType: 'msg',
                    onvalue: 'On',
                    onvalueType: 'str',
                    offvalue: 'Off',
                    offvalueType: 'str'
                }
                : { ...node }
        })
        await helper.load(nodeImports, flowComment3)
        verifyFlowLoaded(helper, flowComment3)

        const base = helper.getNode('config-ui-base')
        const sNode = helper.getNode('node-ui-switch')
        const widget = base.ui.widgets.get('node-ui-switch')
        const complete = helper.getNode('helper-node-complete')
        const helperAfterSwitch = helper.getNode('helper-node')

        const sendAndWaitBoth = (msg) => {
            const p = Promise.all([
                new Promise((resolve) => helperAfterSwitch.once('input', resolve)),
                new Promise((resolve) => complete.once('input', resolve))
            ]).then(([out]) => out)
            sNode.receive(msg)
            return p
        }

        const waitComplete = (msg) => new Promise((resolve) => {
            complete.once('input', resolve)
            sNode.receive(msg)
        })

        const toggle = (value) => new Promise((resolve) => {
            helperAfterSwitch.once('input', resolve)
            widget.hooks.onChange.call(sNode, sNode.getState(), value, { id: 'conn' }, 'node-ui-switch')
        })

        const firstOut = await sendAndWaitBoth({ payload: 'On', topic: 'the/topic' })
        firstOut.should.containEql({ payload: 'On', topic: 'the/topic' })
        sNode.getState().should.containEql({ payload: 'On', topic: 'the/topic' })

        const toggleOff1 = await toggle(false)
        toggleOff1.should.containEql({ payload: 'Off', topic: 'the/topic' })

        const toggleOn1 = await toggle(true)
        toggleOn1.should.containEql({ payload: 'On', topic: 'the/topic' })

        await waitComplete({ enabled: false })
        statestore.getProperty('node-ui-switch', 'enabled').should.equal(false)
        sNode.getState().payload.should.equal('On')
        sNode.getState().topic.should.equal('the/topic')
        should(sNode.getState().enabled).be.undefined()

        await waitComplete({ enabled: true })
        statestore.getProperty('node-ui-switch', 'enabled').should.equal(true)
        sNode.getState().payload.should.equal('On')
        sNode.getState().topic.should.equal('the/topic')
        should(sNode.getState().enabled).be.undefined()

        const toggleOff2 = await toggle(false)
        toggleOff2.should.containEql({ payload: 'Off', topic: 'the/topic' })
        should(toggleOff2.enabled).be.undefined()
    })

    it('should retain UISwitch.vue state across disable/enable inputs and page reload (#622)', function () {
        const switchVuePath = path.join(__dirname, '../../../ui/src/widgets/ui-switch/UISwitch.vue')
        const src = fs.readFileSync(switchVuePath, 'utf8')
        const scriptMatch = src.match(/<script>\n([\s\S]*?)\n<\/script>/)
        if (!scriptMatch) {
            throw new Error('UISwitch.vue is missing <script>')
        }
        const script = scriptMatch[1]
            .replace("import DOMPurify from 'dompurify'\n", 'const DOMPurify = { sanitize: (value) => value }\n')
            .replace(/import \{ mapState \} from 'vuex'.*\n/, 'const mapState = () => ({})\n')
            .replace('export default ', 'module.exports = ')
        const sandbox = { module: { exports: {} }, exports: {} }
        vm.runInNewContext(script, sandbox, { filename: switchVuePath })
        const component = sandbox.module.exports

        const commits = []
        const ctx = {
            id: 'sw-1',
            props: { evaluated: { on: 'On', off: 'Off' } },
            selection: null,
            loading: false,
            messages: {},
            $store: {
                commit: (type, payload) => commits.push({ type, payload })
            },
            get value () {
                return this.selection
            }
        }

        component.methods.onInput.call(ctx, { payload: 'On', topic: 'the/topic' })
        ctx.selection.should.equal('On')
        component.computed.status.get.call(ctx).should.equal(true)
        commits.should.have.length(1)

        component.methods.onInput.call(ctx, { enabled: false })
        ctx.selection.should.equal('On')
        component.computed.status.get.call(ctx).should.equal(true)
        commits.should.have.length(1)

        component.methods.onInput.call(ctx, { enabled: true })
        ctx.selection.should.equal('On')
        component.computed.status.get.call(ctx).should.equal(true)
        commits.should.have.length(1)

        // Simulate reload: reset local selection and invoke onLoad with stored server state
        ctx.selection = null
        component.methods.onLoad.call(ctx, { payload: 'On', topic: 'the/topic' })
        ctx.selection.should.equal('On')
        component.computed.status.get.call(ctx).should.equal(true)
    })
})
