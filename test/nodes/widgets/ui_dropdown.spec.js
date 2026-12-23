const helper = require('node-red-node-test-helper')
const should = require('should')
const { io } = require('socket.io-client')

const datastore = require('../../../nodes/store/data.js')
const statestore = require('../../../nodes/store/state.js')
// load test 1 standard test data (base, page, group, theme, slider)
const { testData1 } = require('../fixtures/index.js')
const { verifyFlowLoaded } = require('../utils.js')
const testFlow1 = testData1.flows
const nodeImports = testData1.getImports(null, ['ui_dropdown'])

helper.init(require.resolve('node-red'))

describe('ui-dropdown node', function () {
    let sockets = []

    beforeEach(function (done) {
        helper.startServer(done)
    })

    afterEach(function (done) {
        sockets.forEach(socket => socket.close())
        sockets = []
        datastore.clear('node-ui-dropdown')
        statestore.reset('node-ui-dropdown')
        helper.unload()
        helper.stopServer(done)
    })

    const flow = [
        {
            id: 'helper-node',
            type: 'helper'
        },
        {
            id: 'node-ui-dropdown',
            type: 'ui-dropdown',
            z: 'tab-id',
            group: 'config-ui-group',
            name: '',
            label: 'Select Option:',
            tooltip: '',
            order: 0,
            width: '2',
            height: '1',
            passthru: true,
            multiple: false,
            options: [
                {
                    label: 'A',
                    value: 'a',
                    type: 'str'
                },
                {
                    label: 'B',
                    value: 'b',
                    type: 'str'
                }
            ],
            payload: '',
            topic: 'topic',
            topicType: 'str',
            className: '',
            x: 360,
            y: 980,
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
                'node-ui-dropdown'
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
        const n = helper.getNode('node-ui-dropdown')
        should(n).be.an.Object()
    })

    it('should be registered with the ui-base', async function () {
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        const base = helper.getNode('config-ui-base')
        should(base).be.an.Object()
        base.should.have.property('ui')
        base.ui.should.have.property('widgets')
        base.ui.widgets.has('node-ui-dropdown').should.be.true()
    })

    it('should set topic on any messages emitted from this node', async function () {
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        const sNode = helper.getNode('node-ui-dropdown')
        const hNode = helper.getNode('helper-node')
        hNode.on('input', (msg) => {
            // check the message passed to the next node contains the correct topic
            msg.should.have.property('topic', 'topic')
        })

        sNode.receive({ payload: true })
    })

    it('should not send on msg if passthru is set to false', async function () {
        const flow2 = flow.map((node) => {
            return { ...node }
        })

        flow2[1].passthru = false

        await helper.load(nodeImports, flow2)
        verifyFlowLoaded(helper, flow2)

        await new Promise((resolve, reject) => {
            const dNode = helper.getNode('node-ui-dropdown')

            const helperAfterSlider = helper.getNode('helper-node')
            const helperAfterComplete = helper.getNode('helper-node-complete')
            helperAfterComplete.on('input', (msg) => {
                try {
                    dNode.getState().payload.should.equal(msg.payload)
                    msgSent.should.be.false()
                    resolve()
                } catch (err) {
                    reject(err)
                }
            })

            let msgSent = false
            helperAfterSlider.on('input', (msg) => {
                msgSent = true
            })

            dNode.receive({
                payload: 'a'
            })
        })
    })

    it('should update statestore options without saving options to datastore or wiping payload', async function () {
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        const dNode = helper.getNode('node-ui-dropdown')
        const helperAfterComplete = helper.getNode('helper-node-complete')

        const waitForComplete = () => new Promise((resolve) => {
            helperAfterComplete.once('input', () => resolve())
        })

        let done = waitForComplete()
        dNode.receive({ payload: 'a' })
        await done

        done = waitForComplete()
        dNode.receive({ options: ['x', 'y'] })
        await done

        statestore.getProperty('node-ui-dropdown', 'options').should.deepEqual(['x', 'y'])
        const stored = datastore.get('node-ui-dropdown')
        stored.should.have.property('payload', 'a')
        stored.should.not.have.property('options')
        stored.should.not.have.property('ui_update')
    })

    it('should deliver options to live clients via ui_update and omit options when selecting a value', async function () {
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        const base = helper.getNode('config-ui-base')
        const dNode = helper.getNode('node-ui-dropdown')
        const hNode = helper.getNode('helper-node')
        const helperAfterComplete = helper.getNode('helper-node-complete')

        const connectionToken = base.uiShared.connectionTokens.issue({})
        const socket = io(helper.url(), {
            path: '/ui/socket.io',
            reconnection: false,
            auth: { connectionToken }
        })
        sockets.push(socket)
        await new Promise((resolve, reject) => {
            socket.on('connect', resolve)
            socket.on('connect_error', reject)
        })

        const liveInputPromise = new Promise((resolve) => {
            socket.once('msg-input:node-ui-dropdown', (msg) => resolve(msg))
        })
        const completePromise = new Promise((resolve) => {
            helperAfterComplete.once('input', () => resolve())
        })

        dNode.receive({ payload: 'x', options: ['x', 'y'] })
        const [liveMsg] = await Promise.all([liveInputPromise, completePromise])

        liveMsg.should.not.have.property('options')
        liveMsg.should.have.property('ui_update')
        liveMsg.ui_update.should.have.property('options').deepEqual(['x', 'y'])
        statestore.getProperty('node-ui-dropdown', 'options').should.deepEqual(['x', 'y'])

        const stored = datastore.get('node-ui-dropdown')
        stored.should.have.property('payload', 'x')
        stored.should.not.have.property('options')
        stored.should.not.have.property('ui_update')

        const emittedPromise = new Promise((resolve) => {
            hNode.once('input', (msg) => resolve(msg))
        })
        socket.emit('widget-change', 'node-ui-dropdown', 'y')
        const emitted = await emittedPromise

        emitted.should.have.property('payload', 'y')
        emitted.should.not.have.property('options')
        emitted.should.not.have.property('ui_update')
    })
})
