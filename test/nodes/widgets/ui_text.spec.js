const helper = require('node-red-node-test-helper')
const should = require('should') // eslint-disable-line no-unused-vars

const datastore = require('../../../nodes/store/data.js')
const statestore = require('../../../nodes/store/state.js')
const { testData1 } = require('../fixtures/index.js')
const { verifyFlowLoaded, stopServer } = require('../utils.js')

const testFlow1 = testData1.flows
const nodeImports = testData1.getImports(null, ['ui_text'])

helper.init(require.resolve('node-red'))

describe('ui-text node', function () {
    const nodeId = 'node-ui-text'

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
                type: 'ui-text',
                z: 'tab-id',
                group: 'config-ui-group',
                order: 0,
                width: 0,
                height: 0,
                name: 'Text',
                label: 'Value',
                format: '{{msg.payload}}',
                layout: 'row-spread',
                style: false,
                font: 'Arial',
                fontSize: 20,
                color: '#ff0000',
                wires: [],
                ...overrides
            },
            ...testFlow1
        ]
    }

    it('should be loaded and registered with ui-base', async function () {
        const flow = makeFlow()
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        should(widget).be.an.Object()
        widget.type.should.equal('ui-text')
        widget.props.should.have.property('style', false)
    })

    it('should build inline CSS when style is enabled', async function () {
        await helper.load(nodeImports, makeFlow({ style: true, color: '#ff0000', fontSize: 20, font: 'Arial' }))
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        widget.props.should.have.property('style', 'color: #ff0000;font-size: 20px;line-height: 20px;font-family: Arial;')
    })

    it('should persist ui_update properties in statestore', async function () {
        await helper.load(nodeImports, makeFlow())
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        const updates = {
            label: 'New Label',
            layout: 'col-center',
            font: 'Georgia',
            fontSize: 24,
            color: '#00ff00'
        }

        await widget.hooks.beforeSend({ payload: 'ok', ui_update: updates })

        for (const [key, value] of Object.entries(updates)) {
            statestore.getProperty(nodeId, key).should.equal(value)
        }
    })

    it('should evaluate value/valueType from msg path', async function () {
        await helper.load(nodeImports, makeFlow({ value: 'nested.val', valueType: 'msg' }))
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        const msg = await widget.hooks.beforeSend({ payload: 'orig', nested: { val: 'resolved' } })
        msg.payload.should.equal('resolved')
    })

    it('should evaluate value/valueType using jsonata', async function () {
        await helper.load(nodeImports, makeFlow({ value: 'payload * 2', valueType: 'jsonata' }))
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        const msg = await widget.hooks.beforeSend({ payload: 21 })
        msg.payload.should.equal(42)
    })

    it('should preserve payload and warn when value evaluation fails', async function () {
        await helper.load(nodeImports, makeFlow({ value: '1 + (', valueType: 'jsonata' }))
        const tNode = helper.getNode(nodeId)
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        const msg = await widget.hooks.beforeSend({ payload: 'untouched' })
        msg.payload.should.equal('untouched')
        tNode.warn.calledOnce.should.be.true()
        tNode.warn.firstCall.args[0].should.match(/^Error evaluating value property:/)
    })

    it('should call node.error when group is not configured', async function () {
        await helper.load(nodeImports, makeFlow({ group: 'missing-group' }))
        const tNode = helper.getNode(nodeId)
        tNode.error.called.should.be.true()
        tNode.error.firstCall.args[0].should.equal('No group configured')
    })
})
