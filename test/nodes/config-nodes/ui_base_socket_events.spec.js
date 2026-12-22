const EventEmitter = require('events')

const helper = require('node-red-node-test-helper')
const should = require('should') // eslint-disable-line no-unused-vars

const { testData1 } = require('../fixtures/index.js')
const testFlow1 = testData1.flows
const nodeImports = testData1.getImports(null, ['ui_button', 'ui_event'])

helper.init(require.resolve('node-red'))

function nestedArray (depth) {
    let data = []
    for (let i = 0; i < depth; i++) {
        data = [data]
    }
    return data
}

function nextInput (node, timeout = 500) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('no message received')), timeout)
        node.once('input', (msg) => {
            clearTimeout(timer)
            resolve(msg)
        })
    })
}

const settle = () => new Promise(resolve => setTimeout(resolve, 100))

describe('ui-base socket events', function () {
    this.timeout(10000)
    let socket = null
    let escaped = []
    const onEscape = (err) => escaped.push(err)

    const flow = [
        { id: 'tab-id', type: 'tab', label: 'Flow 1' },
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
            passthru: false,
            tooltip: '',
            color: '',
            bgcolor: '',
            className: '',
            icon: '',
            iconPosition: 'left',
            payload: '',
            payloadType: 'str',
            topic: 'topic',
            topicType: 'msg',
            buttonColor: '',
            textColor: '',
            iconColor: '',
            enableClick: true,
            enablePointerdown: false,
            pointerdownPayload: '',
            pointerdownPayloadType: 'str',
            enablePointerup: false,
            pointerupPayload: '',
            pointerupPayloadType: 'str',
            wires: [['helper-1', 'helper-2']]
        },
        {
            id: 'node-ui-event',
            type: 'ui-event',
            z: 'tab-id',
            ui: 'config-ui-base',
            name: '',
            wires: [['helper-1', 'helper-2']]
        },
        { id: 'helper-1', type: 'helper', z: 'tab-id' },
        { id: 'helper-2', type: 'helper', z: 'tab-id' },
        ...testFlow1
    ]

    // connect a fake client, then redeploy so the ui-base binds its socket handlers to it
    async function connect () {
        await helper.load(nodeImports, flow)
        const base = helper.getNode('config-ui-base')
        socket = new EventEmitter()
        socket.id = 'fake-conn-1'
        socket._baseId = base.id
        socket.handshake = { query: {} }
        socket.request = { headers: {} }
        base.uiShared.connections[socket.id] = socket
        await helper.setFlows(flow, 'full')
        socket.listenerCount('widget-load').should.be.above(0)
        return socket
    }

    beforeEach(function (done) {
        escaped = []
        process.on('unhandledRejection', onEscape)
        helper.startServer(done)
    })

    afterEach(function (done) {
        process.off('unhandledRejection', onEscape)
        const base = helper.getNode('config-ui-base')
        if (base && socket) {
            delete base.uiShared.connections[socket.id]
        }
        socket = null
        helper.unload()
        helper.stopServer(done)
    })

    // a listener that throws while socket.io emits an event becomes an uncaught exception
    function emit (event, ...args) {
        try {
            socket.emit(event, ...args)
        } catch (err) {
            escaped.push(err)
        }
    }

    describe('widget-load', function () {
        for (const id of [123, true, { id: 'x' }, ['node-ui-button']]) {
            it(`should ignore a non-string widget id (${JSON.stringify(id)})`, async function () {
                await connect()
                emit('widget-load', id)
                await settle()
                escaped.should.be.empty()
            })
        }

        it('should still answer for a known widget', async function () {
            await connect()
            const answer = new Promise(resolve => socket.on('widget-load:node-ui-button', (msg, state) => resolve(state)))
            emit('widget-load', 'node-ui-button')
            should(await answer).be.an.Object()
            escaped.should.be.empty()
        })
    })

    describe('ids that are not a widget on this dashboard', function () {
        const ids = [
            ['an object that cannot become a string', { toString: 1, valueOf: 1 }],
            ['__proto__', '__proto__'],
            ['a node that is not a widget', 'helper-1']
        ]
        for (const event of ['widget-change', 'widget-send', 'widget-action']) {
            for (const [label, id] of ids) {
                it(`should ignore ${event} for ${label}`, async function () {
                    await connect()
                    const sent = []
                    helper.getNode('helper-1').on('input', (msg) => sent.push(msg))
                    emit(event, id, { payload: 'x' })
                    await settle()
                    escaped.should.be.empty()
                    sent.should.be.empty()
                })
            }
        }

        it('should not answer widget-load for __proto__', async function () {
            await connect()
            let answered = false
            socket.on('widget-load:__proto__', () => { answered = true })
            emit('widget-load', '__proto__')
            await settle()
            escaped.should.be.empty()
            answered.should.be.false()
        })

        it('should still pass a normal widget-change to the flow', async function () {
            await connect()
            const received = nextInput(helper.getNode('helper-1'))
            emit('widget-change', 'node-ui-button', 'changed')
            const msg = await received
            msg.should.have.property('payload') // the button's beforeSend sets its own payload
            escaped.should.be.empty()
        })
    })

    describe('deeply nested messages', function () {
        it('should not let a deeply nested widget-action escape', async function () {
            await connect()
            emit('widget-action', 'node-ui-button', nestedArray(20000))
            await settle()
            escaped.should.be.empty()
        })

        it('should not let a deeply nested ui-event escape', async function () {
            await connect()
            emit('ui-event', 'all', nestedArray(20000))
            await settle()
            escaped.should.be.empty()
        })

        it('should not let a deeply nested ui-event for one node escape', async function () {
            await connect()
            emit('ui-event', 'node-ui-event', nestedArray(20000))
            await settle()
            escaped.should.be.empty()
        })

        it('should still pass a normal widget-action to the flow', async function () {
            await connect()
            const received = nextInput(helper.getNode('helper-1'))
            emit('widget-action', 'node-ui-button', { payload: 'clicked' })
            const msg = await received
            msg.should.have.property('payload')
            escaped.should.be.empty()
        })

        it('should still pass a normal ui-event to the flow', async function () {
            await connect()
            const received = nextInput(helper.getNode('helper-2'))
            emit('ui-event', 'all', { payload: '$pageview' })
            const msg = await received
            msg.should.have.property('payload', '$pageview')
            escaped.should.be.empty()
        })
    })
})
