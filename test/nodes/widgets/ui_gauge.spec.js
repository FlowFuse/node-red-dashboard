const helper = require('node-red-node-test-helper')
const should = require('should') // eslint-disable-line no-unused-vars

const datastore = require('../../../nodes/store/data.js')
const statestore = require('../../../nodes/store/state.js')
const { testData1 } = require('../fixtures/index.js')
const { verifyFlowLoaded, stopServer } = require('../utils.js')

const testFlow1 = testData1.flows
const nodeImports = testData1.getImports(null, ['ui_gauge'])

helper.init(require.resolve('node-red'))

describe('ui-gauge node', function () {
    const nodeId = 'node-ui-gauge'

    beforeEach(function (done) {
        helper.startServer(done)
    })

    afterEach(async function () {
        statestore.reset(nodeId)
        datastore.clear(nodeId)
        await helper.unload()
        await stopServer(helper)
    })

    function makeFlow (overrides = {}) {
        return [
            {
                id: nodeId,
                type: 'ui-gauge',
                z: 'tab-id',
                name: 'Gauge',
                group: 'config-ui-group',
                order: 0,
                width: 3,
                height: 3,
                gtype: 'gauge-half',
                gstyle: 'needle',
                title: 'gauge',
                units: 'units',
                icon: '',
                prefix: '',
                suffix: '',
                segments: [
                    { from: '0', color: '#5cd65c' },
                    { from: '40', color: '#ffc800', text: 'Warm', textType: 'str' }
                ],
                min: '0',
                max: '100',
                sizeThickness: '16',
                sizeGap: '4',
                sizeKeyThickness: '8',
                wires: [['helper-node']],
                ...overrides
            },
            {
                id: 'helper-node',
                type: 'helper'
            },
            ...testFlow1
        ]
    }

    it('should be loaded and registered with ui-base', async function () {
        const flow = makeFlow()
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        const base = helper.getNode('config-ui-base')
        const widget = base.ui.widgets.get(nodeId)
        should(widget).be.an.Object()
        widget.type.should.equal('ui-gauge')
        widget.hooks.should.have.property('onAction', true)
    })

    it('should coerce numeric config fields and normalize segments', async function () {
        await helper.load(nodeImports, makeFlow())
        // ui_gauge.js normalizes segments inside an unawaited forEach(async ...) callback
        await new Promise((resolve) => setImmediate(resolve))

        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        widget.props.should.have.property('min', 0)
        widget.props.should.have.property('max', 100)
        widget.props.should.have.property('sizeThickness', 16)
        widget.props.should.have.property('sizeGap', 4)
        widget.props.should.have.property('sizeKeyThickness', 8)
        widget.props.segments[0].should.match({ from: 0, text: '', textType: 'label' })
        widget.props.segments[1].should.match({ from: 40, text: 'Warm', textType: 'str' })
    })

    it('should persist all supported msg.ui_update properties in statestore', async function () {
        await helper.load(nodeImports, makeFlow())
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        const segments = [{ from: 0, color: '#000000' }]
        const updates = {
            label: 'Load',
            gtype: 'gauge-tank',
            gstyle: 'rounded',
            prefix: '~',
            suffix: '!',
            units: '%',
            icon: 'mdi-gauge',
            segments,
            min: 10,
            max: 90
        }

        await widget.hooks.beforeSend({ payload: 50, ui_update: updates })

        for (const [key, value] of Object.entries(updates)) {
            statestore.getProperty(nodeId, key).should.eql(value)
        }
    })

    it('should alias ui_update.title to label only when label is absent', async function () {
        await helper.load(nodeImports, makeFlow())
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)

        await widget.hooks.beforeSend({ payload: 10, ui_update: { title: 'Title Alias' } })
        statestore.getProperty(nodeId, 'label').should.equal('Title Alias')

        await widget.hooks.beforeSend({ payload: 20, ui_update: { label: 'Explicit', title: 'Ignored' } })
        statestore.getProperty(nodeId, 'label').should.equal('Explicit')
    })

    it('should evaluate value/valueType from msg path', async function () {
        await helper.load(nodeImports, makeFlow({ value: 'reading.temp', valueType: 'msg' }))
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        const msg = await widget.hooks.beforeSend({ payload: 1, reading: { temp: 42 } })
        msg.payload.should.equal(42)
    })

    it('should preserve payload and warn when value evaluation fails', async function () {
        await helper.load(nodeImports, makeFlow({ value: '1 + (', valueType: 'jsonata' }))
        const gNode = helper.getNode(nodeId)
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        const msg = await widget.hooks.beforeSend({ payload: 77 })
        msg.payload.should.equal(77)
        gNode.warn.calledOnce.should.be.true()
        gNode.warn.firstCall.args[0].should.match(/^Error evaluating value property:/)
    })

    it('should append configured topic in beforeSend', async function () {
        await helper.load(nodeImports, makeFlow({ topic: 'sensor/temp', topicType: 'str' }))
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        const msg = await widget.hooks.beforeSend({ payload: 25 })
        msg.should.have.property('topic', 'sensor/temp')
    })

    it('should call node.error when group is not configured', async function () {
        await helper.load(nodeImports, makeFlow({ group: 'missing-group' }))
        const gNode = helper.getNode(nodeId)
        gNode.error.called.should.be.true()
        gNode.error.firstCall.args[0].should.equal('No group configured')
    })
})
