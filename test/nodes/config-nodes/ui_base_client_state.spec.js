const EventEmitter = require('events')
const fs = require('fs')
const path = require('path')

const helper = require('node-red-node-test-helper')
const should = require('should') // eslint-disable-line no-unused-vars

const { testData1, getImports } = require('../fixtures/index.js')
const testFlow1 = testData1.flows

helper.init(require.resolve('node-red'))

// Every widget in nodes/widgets, so a widget added later is covered without changing this test
const widgetsDir = path.join(__dirname, '../../../nodes/widgets')
const widgetFiles = fs.readdirSync(widgetsDir).filter(f => f.endsWith('.js')).map(f => f.replace(/\.js$/, ''))
const widgetTypes = widgetFiles.map(f => f.replace(/_/g, '-'))

// Every msg.ui_update key the widgets read, again taken from the source so new keys are covered
const MARKER = 'client-sent-marker'
const uiUpdateKeys = new Set(['format', 'chartOptions'])
for (const file of widgetFiles) {
    const source = fs.readFileSync(path.join(widgetsDir, file + '.js'), 'utf8')
    for (const match of source.matchAll(/\bupdates?\.(\w+)/g)) {
        uiUpdateKeys.add(match[1])
    }
}
// a client msg that sets every one of those keys, in ui_update and at the top level
function clientMsg () {
    const update = {}
    const msg = { payload: MARKER, topic: MARKER, enabled: MARKER, visible: MARKER, class: MARKER }
    uiUpdateKeys.forEach(key => {
        update[key] = MARKER
        msg[key] = msg[key] ?? MARKER
    })
    msg.ui_update = update
    return msg
}

// paths in obj whose value holds the marker, e.g. ['w-ui-text.state.label']
function markerPaths (obj, prefix = '') {
    if (typeof obj === 'string') {
        return obj.includes(MARKER) ? [prefix] : []
    }
    if (obj && typeof obj === 'object') {
        return Object.entries(obj).flatMap(([k, v]) => markerPaths(v, prefix ? prefix + '.' + k : k))
    }
    return []
}

const settle = (ms = 100) => new Promise(resolve => setTimeout(resolve, ms))

describe('ui-base client messages and shared widget state', function () {
    this.timeout(15000)

    let socket = null

    const widgetNodes = widgetTypes.map((type, i) => ({
        id: 'w-' + type,
        type,
        z: 'tab-id',
        group: 'config-ui-group',
        ui: 'config-ui-base',
        name: '',
        order: i + 1,
        width: 0,
        height: 0,
        templateScope: 'local',
        format: '<div>author</div>',
        segments: [],
        options: [],
        wires: [[]]
    }))

    // the button also sends a client click into every other widget, as a flow could
    const everyOtherWidget = widgetNodes.map(n => n.id).filter(id => id !== 'w-ui-button')

    const flow = [
        { id: 'tab-id', type: 'tab', label: 'Flow 1' },
        ...widgetNodes.map(n => {
            if (n.type === 'ui-button') {
                return { ...n, wires: [['set-format', ...everyOtherWidget]] }
            }
            if (n.type === 'ui-slider') {
                return { ...n, wires: [['w-ui-text']] }
            }
            return n
        }),
        // a flow message that follows a client click must still update state downstream
        {
            id: 'set-format',
            type: 'change',
            z: 'tab-id',
            rules: [{ t: 'set', p: 'ui_update', pt: 'msg', to: '{"format":"<div>set by the flow</div>"}', tot: 'json' }],
            wires: [['w-ui-template']]
        },
        ...testFlow1
    ]

    const nodeImports = [
        ...getImports(['ui_base', 'ui_page', 'ui_group', 'ui_theme'], widgetFiles),
        require('@node-red/nodes/core/function/15-change.js')
    ]

    function renamedEventFlow (name) {
        return flow.map(n => n.id === 'w-ui-event' ? { ...n, name } : n)
    }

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
        return socket
    }

    // what any client is given: the ui-config sent on (re)connect and redeploy
    async function uiConfig () {
        // a redeploy can send more than one ui-config; wait for the one that lists the widgets
        const config = new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('no ui-config with the widgets')), 3000)
            const onConfig = (id, payload) => {
                if (payload?.widgets?.['w-ui-template']) {
                    clearTimeout(timer)
                    socket.off('ui-config', onConfig)
                    resolve(payload)
                }
            }
            socket.on('ui-config', onConfig)
        })
        await helper.setFlows(renamedEventFlow('redeploy-' + Date.now()), 'nodes')
        return config
    }

    // what any client is given: the answer to widget-load
    function widgetLoad (id) {
        return new Promise(resolve => {
            socket.once('widget-load:' + id, (msg, state) => resolve({ msg, state }))
            socket.emit('widget-load', id)
            setTimeout(() => resolve(null), 500)
        })
    }

    beforeEach(function (done) {
        helper.startServer(done)
    })

    afterEach(function (done) {
        const base = helper.getNode('config-ui-base')
        if (base && socket) {
            delete base.uiShared.connections[socket.id]
        }
        socket = null
        helper.unload()
        helper.stopServer(done)
    })

    it('should load every widget type', async function () {
        await connect()
        for (const n of widgetNodes) {
            should(helper.getNode(n.id)).be.an.Object()
        }
        uiUpdateKeys.size.should.be.above(20)
    })

    for (const event of ['widget-action', 'widget-send', 'widget-change']) {
        it(`should not give other clients any widget state sent in a ${event}`, async function () {
            await connect()
            for (const n of widgetNodes) {
                socket.emit(event, n.id, clientMsg())
            }
            await settle(300)

            const config = await uiConfig()
            markerPaths(config.widgets).should.eql([])
            for (const n of widgetNodes) {
                const loaded = await widgetLoad(n.id)
                markerPaths(loaded?.state, n.id).should.eql([])
            }
        })
    }

    it('should not give other clients any widget state a client click sends through the flow', async function () {
        await connect()
        socket.emit('widget-action', 'w-ui-button', clientMsg())
        await settle(500)

        const config = await uiConfig()
        markerPaths(config.widgets).should.eql([])
        for (const n of widgetNodes) {
            const loaded = await widgetLoad(n.id)
            markerPaths(loaded?.state, n.id).should.eql([])
        }
    })

    it('should not pass the control properties of a client click on to the flow', async function () {
        await connect()
        helper.getNode('w-ui-button').receive({ payload: 'from flow', ui_update: { label: 'flow label' }, enabled: true, class: 'flow-class' })
        await settle()

        const received = new Promise(resolve => helper.getNode('w-ui-text').once('input', resolve))
        socket.emit('widget-action', 'w-ui-button', { payload: 'from flow', ui_update: { label: MARKER }, enabled: MARKER, visible: MARKER, class: MARKER, options: MARKER })
        const msg = await received
        for (const key of ['ui_update', 'enabled', 'visible', 'class', 'options']) {
            msg.should.not.have.property(key)
        }
        // what the flow set is untouched
        const loaded = await widgetLoad('w-ui-button')
        loaded.state.should.have.property('label', 'flow label')
        loaded.state.should.have.property('class', 'flow-class')
    })

    it('should keep the control properties the flow stored when a client changes a value', async function () {
        await connect()
        helper.getNode('w-ui-slider').receive({ payload: 10, class: 'flow-class' })
        await settle()

        const received = new Promise(resolve => helper.getNode('w-ui-text').once('input', resolve))
        socket.emit('widget-change', 'w-ui-slider', 20)
        const msg = await received
        msg.should.have.property('payload', 20)
        msg.should.have.property('class', 'flow-class')
    })

    it('should still keep a ui_update sent by the flow', async function () {
        await connect()
        helper.getNode('w-ui-template').receive({ ui_update: { format: '<div>flow update</div>' } })
        await settle()

        const loaded = await widgetLoad('w-ui-template')
        loaded.state.should.have.property('format', '<div>flow update</div>')
        const config = await uiConfig()
        config.widgets['w-ui-template'].props.should.have.property('format', '<div>flow update</div>')
    })

    it('should still keep a ui_update the flow sends after a client click', async function () {
        await connect()
        socket.emit('widget-action', 'w-ui-button', { payload: 'click', ui_update: { format: MARKER } })
        await settle(300)

        const loaded = await widgetLoad('w-ui-template')
        loaded.state.should.have.property('format', '<div>set by the flow</div>')
    })
})
