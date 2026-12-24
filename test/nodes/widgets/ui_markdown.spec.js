const helper = require('node-red-node-test-helper')
const should = require('should') // eslint-disable-line no-unused-vars

const { testData1 } = require('../fixtures/index.js')
const { verifyFlowLoaded, stopServer } = require('../utils.js')

const testFlow1 = testData1.flows
const nodeImports = testData1.getImports(null, ['ui_markdown'])

helper.init(require.resolve('node-red'))

describe('ui-markdown node', function () {
    const nodeId = 'node-ui-markdown'

    beforeEach(function (done) {
        helper.startServer(done)
    })

    afterEach(async function () {
        await helper.unload()
        await stopServer(helper)
    })

    function makeFlow (overrides = {}) {
        return [
            {
                id: nodeId,
                type: 'ui-markdown',
                z: 'tab-id',
                group: 'config-ui-group',
                name: 'Markdown',
                order: 0,
                width: 0,
                height: 0,
                content: '# Hello',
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
        widget.type.should.equal('ui-markdown')
        widget.props.should.have.property('content', '# Hello')
    })

    it('should call node.error when group is not configured', async function () {
        await helper.load(nodeImports, makeFlow({ group: 'missing-group' }))
        const mNode = helper.getNode(nodeId)
        mNode.error.called.should.be.true()
        mNode.error.firstCall.args[0].should.equal('No group configured')
    })
})
