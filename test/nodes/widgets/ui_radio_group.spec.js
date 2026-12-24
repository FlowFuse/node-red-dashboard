const helper = require('node-red-node-test-helper')
const should = require('should') // eslint-disable-line no-unused-vars

const datastore = require('../../../nodes/store/data.js')
const statestore = require('../../../nodes/store/state.js')
const { testData1 } = require('../fixtures/index.js')
const { verifyFlowLoaded, stopServer } = require('../utils.js')

const testFlow1 = testData1.flows
const nodeImports = testData1.getImports(null, ['ui_radio_group'])

helper.init(require.resolve('node-red'))

describe('ui-radio-group node', function () {
    const nodeId = 'node-ui-radio-group'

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
                type: 'ui-radio-group',
                z: 'tab-id',
                name: 'Radio Group',
                group: 'config-ui-group',
                order: 0,
                width: 0,
                height: 0,
                label: 'Pick one',
                columns: 1,
                options: [{ label: 'A', value: 'a', type: 'str' }],
                topic: 'radio/topic',
                topicType: 'str',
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

    it('should be loaded and registered with onChange enabled', async function () {
        const flow = makeFlow()
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        should(widget).be.an.Object()
        widget.type.should.equal('ui-radio-group')
        widget.hooks.should.have.property('onChange', true)
    })

    it('should persist ui_update label, columns, and options in statestore', async function () {
        await helper.load(nodeImports, makeFlow())
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        const options = [{ label: 'X', value: 'x' }]

        await widget.hooks.beforeSend({ ui_update: { label: 'New Label', columns: 3, options } })

        statestore.getProperty(nodeId, 'label').should.equal('New Label')
        statestore.getProperty(nodeId, 'columns').should.equal(3)
        statestore.getProperty(nodeId, 'options').should.eql(options)
    })

    it('should append configured topic in beforeSend', async function () {
        await helper.load(nodeImports, makeFlow())
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        const msg = await widget.hooks.beforeSend({ payload: 'a' })
        msg.should.have.property('topic', 'radio/topic')
    })

    it('should call node.error when group is not configured', async function () {
        await helper.load(nodeImports, makeFlow({ group: 'missing-group' }))
        const rNode = helper.getNode(nodeId)
        rNode.error.called.should.be.true()
        rNode.error.firstCall.args[0].should.equal('No group configured')
    })
})
