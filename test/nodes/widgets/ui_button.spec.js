const helper = require('node-red-node-test-helper')
const should = require('should') // eslint-disable-line no-unused-vars
const sinon = require('sinon/lib/sinon.js')

const statestore = require('../../../nodes/store/state.js')

// load test 1 standard test data (base, page, group, theme, button)
const { testData1 } = require('../fixtures/index.js')
const { verifyFlowLoaded } = require('../utils.js')
const testFlow1 = testData1.flows
const nodeImports = testData1.getImports(null, ['ui_button'])

helper.init(require.resolve('node-red'))

/** utility to wait for an event and return a promise */
function on (emitter, event) {
    return new Promise((resolve) => {
        emitter.on(event, resolve)
    })
}

describe('ui-button node', function () {
    beforeEach(function (done) {
        helper.startServer(done)
    })

    afterEach(function (done) {
        helper.unload()
        statestore.reset('node-ui-button')
        helper.stopServer(done)
    })

    const flow = [
        {
            id: 'node-ui-button',
            type: 'ui-button',
            z: 'tab-id',
            group: 'config-ui-group',
            name: '',
            label: 'button',
            order: 0,
            width: 0,
            height: 0,
            emulateClick: true,
            tooltip: '',
            color: '',
            bgcolor: '',
            className: '',
            icon: '',
            payload: 'I was clicked',
            payloadType: 'str',
            topic: 'topic',
            topicType: 'msg',
            x: 290,
            y: 180,
            wires: [
                ['helper-node']
            ]
        },
        {
            id: 'helper-node',
            type: 'helper'
        },
        ...testFlow1
    ]

    it('should be loaded', async function () {
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)
        const button = helper.getNode('node-ui-button')
        should(button).be.an.Object()
    })

    it('should be registered with the ui-base', async function () {
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)
        const base = helper.getNode('config-ui-base')
        should(base).be.an.Object()
        base.should.have.property('ui')
        base.ui.should.have.property('widgets')
        base.ui.widgets.has('node-ui-button').should.be.true()
    })

    it('should be registered with the ui-base with the correct defaults', async function () {
        // "runtime-event",{id:"runtime-state",payload:{state: 'stop', error:"missing-types", type:"warning",text:"notification.warnings.missing-types",types:activeFlowConfig.missingTypes},retain:true});
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)
        const base = helper.getNode('config-ui-base')
        const widget = base.ui.widgets.get('node-ui-button')

        // base config should be correct
        widget.id.should.equal('node-ui-button')
        widget.type.should.equal('ui-button')

        // default UI component state
        widget.should.have.property('state')
        widget.state.should.have.property('enabled', true)
        widget.state.should.have.property('visible', true)

        // check we have our properties set correctly
        widget.should.have.property('props')
        widget.props.should.have.property('label', flow[0].label)
    })

    it('should emit a msg-input event via socketio when the node receives an input in Node-RED', async function () {
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)
        const base = helper.getNode('config-ui-base')

        // mock a socket.io socket connection and add it to the connections lookup
        const socket = {
            id: 'fake-conn-id',
            emit: sinon.spy()
        }

        // add a fake connection so that button has somewhere to emit to and we can spy on it
        base.uiShared.connections['fake-conn-id'] = socket

        // now send a message to the node
        const button = helper.getNode('node-ui-button')
        const hNode = helper.getNode('helper-node')
        await new Promise((resolve, reject) => {
            hNode.on('input', (msg) => {
                try {
                    socket.emit.calledOnce.should.be.true()
                    const args = socket.emit.args[0] // [0][0] is the event name, [0][1] is the payload
                    args[0].should.equal('msg-input:' + button.id)
                    args[1].should.be.an.Object()
                    args[1].should.have.property('payload', 'I was clicked')
                    resolve()
                } catch (err) {
                    console.error(err)
                    reject(err)
                }
            })
            button.receive({})
        })
    })

    it('should receive an iso date in payload', async function () {
        const copyOfFlow = JSON.parse(JSON.stringify(flow))
        const buttonDefinition = copyOfFlow.find(n => n.id === 'node-ui-button')
        buttonDefinition.payload = 'iso'
        buttonDefinition.payloadType = 'date'
        await helper.load(nodeImports, copyOfFlow)
        verifyFlowLoaded(helper, copyOfFlow)
        const base = helper.getNode('config-ui-base')

        // setup a fake connection so that button has somewhere to emit to and we can spy on it
        const socket = {
            id: 'fake-conn-id',
            emit: sinon.spy()
        }
        base.uiShared.connections['fake-conn-id'] = socket // fake connection so that button has somewhere to emit

        // send a message to the button node
        const button = helper.getNode('node-ui-button')
        const hNode = helper.getNode('helper-node')
        const inputPromise = on(hNode, 'input')
        button.receive({})
        const msg = await inputPromise

        // tests
        socket.emit.calledOnce.should.be.true()
        const [eventName, message] = socket.emit.args[0] // [0][0] is the event name, [0][1] is the payload
        eventName.should.equal('msg-input:' + button.id)
        message.should.equal(msg)
        msg.should.have.property('payload').and.be.a.String()
        new Date(msg.payload).getTime().should.be.approximately(Date.now(), 500) // within 0.5 second
    })

    it('should receive a date object in payload', async function () {
        const copyOfFlow = JSON.parse(JSON.stringify(flow))
        const buttonDefinition = copyOfFlow.find(n => n.id === 'node-ui-button')
        buttonDefinition.payload = 'object'
        buttonDefinition.payloadType = 'date'
        await helper.load(nodeImports, copyOfFlow)
        verifyFlowLoaded(helper, copyOfFlow)
        const base = helper.getNode('config-ui-base')

        // setup a fake connection so that button has somewhere to emit to and we can spy on it
        const socket = {
            id: 'fake-conn-id',
            emit: sinon.spy()
        }
        base.uiShared.connections['fake-conn-id'] = socket // fake connection so that button has somewhere to emit

        // send a message to the button node
        const button = helper.getNode('node-ui-button')
        const hNode = helper.getNode('helper-node')
        const inputPromise = on(hNode, 'input')
        button.receive({})
        const msg = await inputPromise

        // tests
        socket.emit.calledOnce.should.be.true()
        const [eventName, message] = socket.emit.args[0] // [0][0] is the event name, [0][1] is the payload
        eventName.should.equal('msg-input:' + button.id)
        message.should.equal(msg)
        msg.should.have.property('payload').and.be.an.instanceOf(Date)
        msg.payload.getTime().should.be.approximately(Date.now(), 500) // within 0.5 second
    })

    it('should receive an epoch time value in payload', async function () {
        const copyOfFlow = JSON.parse(JSON.stringify(flow))
        const buttonDefinition = copyOfFlow.find(n => n.id === 'node-ui-button')
        buttonDefinition.payload = '' // should be blank for epoch time
        buttonDefinition.payloadType = 'date'
        await helper.load(nodeImports, copyOfFlow)
        verifyFlowLoaded(helper, copyOfFlow)
        const base = helper.getNode('config-ui-base')

        // setup a fake connection so that button has somewhere to emit to and we can spy on it
        const socket = {
            id: 'fake-conn-id',
            emit: sinon.spy()
        }
        base.uiShared.connections['fake-conn-id'] = socket // fake connection so that button has somewhere to emit

        // send a message to the button node
        const button = helper.getNode('node-ui-button')
        const hNode = helper.getNode('helper-node')
        const inputPromise = on(hNode, 'input')
        button.receive({})
        const msg = await inputPromise

        // tests
        socket.emit.calledOnce.should.be.true()
        const [eventName, message] = socket.emit.args[0] // [0][0] is the event name, [0][1] is the payload
        eventName.should.equal('msg-input:' + button.id)
        message.should.equal(msg)
        msg.should.have.property('payload').and.be.a.Number()
        msg.payload.should.be.approximately(Date.now(), 500) // within 0.5 second
    })

    describe('navigate, popup and modal payloads', function () {
        // the UI does the navigation, the msg reports where it went
        const dialogGroup = {
            id: 'config-ui-dialog-group',
            type: 'ui-group',
            name: 'Settings dialog',
            page: 'config-ui-page',
            groupType: 'dialog'
        }

        async function clickWith (payloadType, payload) {
            const copyOfFlow = JSON.parse(JSON.stringify(flow))
            const buttonDefinition = copyOfFlow.find(n => n.id === 'node-ui-button')
            buttonDefinition.payloadType = payloadType
            buttonDefinition.payload = payload
            copyOfFlow.push(dialogGroup)
            await helper.load(nodeImports, copyOfFlow)
            const hNode = helper.getNode('helper-node')
            const inputPromise = on(hNode, 'input')
            helper.getNode('node-ui-button').receive({})
            return inputPromise
        }

        it('sends the page name for a page', async function () {
            const msg = await clickWith('navigate', 'config-ui-page')
            msg.should.have.property('payload', 'Page 1')
        })

        it('sends back, prev or next for the relative options', async function () {
            for (const [payload, expected] of [['_back', 'back'], ['_prev', 'prev'], ['_next', 'next']]) {
                const msg = await clickWith('navigate', payload)
                msg.should.have.property('payload', expected)
                helper.unload()
            }
        })

        it('sends the dialog group name for popup and modal', async function () {
            for (const type of ['popup', 'modal']) {
                const msg = await clickWith(type, 'config-ui-dialog-group')
                msg.should.have.property('payload', 'Settings dialog')
                helper.unload()
            }
        })
    })

    // A message that only enables, hides or restyles the button is not a click.
    // An empty message, and a control message that also carries a payload, still are.
    describe('control messages do not emulate a click', function () {
        function flowWithComplete () {
            return [
                ...flow,
                {
                    id: 'helper-node-complete',
                    type: 'helper'
                },
                {
                    id: 'node-on-complete',
                    type: 'complete',
                    z: 'tab-id',
                    name: '',
                    scope: ['node-ui-button'],
                    uncaught: false,
                    x: 640,
                    y: 180,
                    wires: [['helper-node-complete']]
                }
            ]
        }

        async function receive (msg, testFlow = flowWithComplete()) {
            await helper.load(nodeImports, testFlow)
            verifyFlowLoaded(helper, testFlow)
            const sent = []
            helper.getNode('helper-node').on('input', (forwarded) => sent.push(forwarded))
            const finished = on(helper.getNode('helper-node-complete'), 'input')
            helper.getNode('node-ui-button').receive(msg)
            await finished
            return sent
        }

        it('does not send when the message only sets enabled', async function () {
            const sent = await receive({ enabled: false })
            sent.should.have.length(0)
            statestore.getProperty('node-ui-button', 'enabled').should.equal(false)
        })

        it('still sends when enabled is paired with a null payload', async function () {
            const sent = await receive({ enabled: true, payload: null })
            sent.should.have.length(1)
            sent[0].should.have.property('payload', 'I was clicked')
            statestore.getProperty('node-ui-button', 'enabled').should.equal(true)
        })

        it('does not send when the message only sets visible', async function () {
            const sent = await receive({ visible: false })
            sent.should.have.length(0)
            statestore.getProperty('node-ui-button', 'visible').should.equal(false)
        })

        it('does not send when the message only sets class', async function () {
            const sent = await receive({ class: 'warn' })
            sent.should.have.length(0)
            statestore.getProperty('node-ui-button', 'class').should.equal('warn')
        })

        it('does not send when the message only updates the label', async function () {
            const sent = await receive({ ui_update: { label: 'Go' } })
            sent.should.have.length(0)
            statestore.getProperty('node-ui-button', 'label').should.equal('Go')
        })

        it('does not send when the message only sets enabled for a single client', async function () {
            const perClientFlow = flowWithComplete().map(node => node.type === 'ui-base'
                ? { ...node, acceptsClientConfig: ['ui-button'] }
                : node)
            const sent = await receive({ enabled: false, _client: { socketId: 'abc' } }, perClientFlow)
            sent.should.have.length(0)
            statestore.getProperty('node-ui-button', 'enabled').should.equal(true) // other clients keep the button
        })

        it('does not send when enabled arrives with client data the button does not accept', async function () {
            const sent = await receive({ enabled: false, _client: { socketId: 'abc' } })
            sent.should.have.length(0)
            statestore.getProperty('node-ui-button', 'enabled').should.equal(false)
        })

        it('still sends when the message only carries client data', async function () {
            const sent = await receive({ _client: { socketId: 'abc' } })
            sent.should.have.length(1)
            sent[0].should.have.property('payload', 'I was clicked')
        })

        it('still sends the configured payload when enabled arrives with a payload', async function () {
            const sent = await receive({ enabled: false, payload: 'pressed' })
            sent.should.have.length(1)
            sent[0].should.have.property('payload', 'I was clicked')
            statestore.getProperty('node-ui-button', 'enabled').should.equal(false)
        })

        it('still sends when the payload is null and nothing else is a control property', async function () {
            const sent = await receive({ payload: null })
            sent.should.have.length(1)
            sent[0].should.have.property('payload', 'I was clicked')
        })

        it('still builds the click payload for a pointer event from the dashboard', async function () {
            await helper.load(nodeImports, flow)
            verifyFlowLoaded(helper, flow)
            const widget = helper.getNode('config-ui-base').ui.widgets.get('node-ui-button')
            const msg = await widget.hooks.beforeSend({ _event: { type: 'click' }, enabled: false })
            msg.should.have.property('payload', 'I was clicked')
            msg.should.have.property('enabled', false)
        })
    })
})
