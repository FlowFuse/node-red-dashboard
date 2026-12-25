const helper = require('node-red-node-test-helper')
const should = require('should') // eslint-disable-line no-unused-vars

const datastore = require('../../../nodes/store/data.js')
const statestore = require('../../../nodes/store/state.js')
const { testData1 } = require('../fixtures/index.js')
const { verifyFlowLoaded, stopServer } = require('../utils.js')

const testFlow1 = testData1.flows
const nodeImports = testData1.getImports(null, ['ui_button_group'])

helper.init(require.resolve('node-red'))

describe('ui-button-group node', function () {
    const nodeId = 'node-ui-button-group'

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
                type: 'ui-button-group',
                z: 'tab-id',
                name: 'Button Group',
                group: 'config-ui-group',
                order: 0,
                width: 0,
                height: 0,
                label: 'Choices',
                options: [
                    { label: 'One', value: 'one', valueType: 'str' },
                    { label: '', value: '42', valueType: 'num' },
                    { label: 'Yes', value: 'true', valueType: 'bool' },
                    { label: 'Obj', value: '{"a":1,"b":2}', valueType: 'json' }
                ],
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

    it('should load, register with onChange, and evaluate option values', async function () {
        const flow = makeFlow()
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        should(widget).be.an.Object()
        widget.type.should.equal('ui-button-group')
        widget.hooks.should.have.property('onChange', true)
        widget.props.options.map(o => o.value).should.eql(['one', 42, true, { a: 1, b: 2 }])
    })

    it('should update node.status when payload matches primitive or object options', async function () {
        await helper.load(nodeImports, makeFlow())
        const bgNode = helper.getNode(nodeId)
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)

        widget.hooks.beforeSend({ payload: 'one' })
        bgNode.status.lastCall.args[0].should.eql({ fill: 'blue', shape: 'dot', text: 'One' })

        widget.hooks.beforeSend({ payload: 42 })
        bgNode.status.lastCall.args[0].should.eql({ fill: 'blue', shape: 'dot', text: '42' })

        widget.hooks.beforeSend({ payload: { a: 1, b: 2 } })
        bgNode.status.lastCall.args[0].should.eql({ fill: 'blue', shape: 'dot', text: 'Obj' })
    })

    it('should not call node.status for undefined or unmatched payloads', async function () {
        await helper.load(nodeImports, makeFlow())
        const bgNode = helper.getNode(nodeId)
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)

        bgNode.status.resetHistory()
        widget.hooks.beforeSend({})
        widget.hooks.beforeSend({ payload: 'unknown' })
        bgNode.status.called.should.be.false()
    })

    it('should persist ui_update options and label in statestore', async function () {
        await helper.load(nodeImports, makeFlow())
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        const options = [{ label: 'New', value: 'new' }]

        widget.hooks.beforeSend({ ui_update: { options, label: 'Updated Choices' } })

        statestore.getProperty(nodeId, 'options').should.eql(options)
        statestore.getProperty(nodeId, 'label').should.equal('Updated Choices')
    })

    it('should call node.error when group is not configured', async function () {
        await helper.load(nodeImports, makeFlow({ group: 'missing-group' }))
        const bgNode = helper.getNode(nodeId)
        bgNode.error.called.should.be.true()
        bgNode.error.firstCall.args[0].should.equal('No group configured')
    })
})
