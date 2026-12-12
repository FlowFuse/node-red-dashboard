const EventEmitter = require('events')

const helper = require('node-red-node-test-helper')
const should = require('should') // eslint-disable-line no-unused-vars

const { testData1 } = require('../fixtures/index.js')
const { verifyFlowLoaded } = require('../utils.js')

const testFlow1 = testData1.flows
const nodeImports = testData1.getImports(null, ['ui_notification'])

helper.init(require.resolve('node-red'))

function connectFakeClient (base, id) {
    const socket = new EventEmitter()
    socket.id = id
    socket._baseId = base.id
    socket.handshake = { query: {} }
    base.uiShared.connections[id] = socket
    return socket
}

function nextInput (node, timeout = 1000) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('no message received')), timeout)
        node.once('input', (msg) => {
            clearTimeout(timer)
            resolve(msg)
        })
    })
}

describe('ui-notification topic', function () {
    let base = null
    const socketIds = []

    beforeEach(function (done) {
        helper.startServer(done)
    })

    afterEach(function (done) {
        if (base && base.uiShared) {
            socketIds.forEach(id => delete base.uiShared.connections[id])
        }
        socketIds.length = 0
        base = null
        helper.unload()
        helper.stopServer(done)
    })

    const flow = [
        {
            id: 'node-ui-notification',
            type: 'ui-notification',
            z: 'tab-id',
            ui: 'config-ui-base',
            name: '',
            position: 'center center',
            colorDefault: true,
            displayTime: '5',
            showCountdown: true,
            outputs: 1,
            allowDismiss: true,
            dismissText: 'Cancel',
            allowConfirm: true,
            confirmText: 'Confirm',
            raw: false,
            className: '',
            wires: [['helper-node']]
        },
        {
            id: 'helper-node',
            type: 'helper'
        },
        ...testFlow1
    ]

    async function loadWithClient (nodeFlow) {
        await helper.load(nodeImports, nodeFlow)
        verifyFlowLoaded(helper, nodeFlow)
        base = helper.getNode('config-ui-base')
        const socket = connectFakeClient(base, 'fake-conn-1')
        socketIds.push(socket.id)
        // A full deploy rebinds widget-action on clients that were already connected.
        await helper.setFlows(nodeFlow, 'full')
        base = helper.getNode('config-ui-base')
        return socket
    }

    it('keeps the triggering topic when the notification is confirmed, dismissed or times out', async function () {
        const socket = await loadWithClient(flow)
        const node = helper.getNode('node-ui-notification')
        const helperNode = helper.getNode('helper-node')

        const opened = nextInput(helperNode)
        node.receive({ payload: 'Confirm Power Off', topic: 'poweroff', requestId: 'req-1' })
        const first = await opened
        first.should.have.property('payload', 'Confirm Power Off')
        first.should.have.property('topic', 'poweroff')
        first.should.have.property('requestId', 'req-1')

        for (const reason of ['confirm_clicked', 'dismiss_clicked', 'timeout']) {
            const closed = nextInput(helperNode)
            socket.emit('widget-action', node.id, {
                payload: reason,
                topic: 'poweroff',
                requestId: 'req-1'
            })
            const msg = await closed
            msg.should.have.property('payload', reason)
            msg.should.have.property('topic', 'poweroff')
            msg.should.have.property('requestId', 'req-1')
        }
    })

    it('still replaces the topic when the node defines one', async function () {
        const nodeFlow = JSON.parse(JSON.stringify(flow))
        const notification = nodeFlow.find(item => item.id === 'node-ui-notification')
        notification.topic = 'from-node'
        notification.topicType = 'str'

        const socket = await loadWithClient(nodeFlow)
        const node = helper.getNode('node-ui-notification')
        const closed = nextInput(helper.getNode('helper-node'))
        socket.emit('widget-action', node.id, { payload: 'confirm_clicked', topic: 'from-msg' })
        const msg = await closed
        msg.should.have.property('payload', 'confirm_clicked')
        msg.should.have.property('topic', 'from-node')
    })
})
