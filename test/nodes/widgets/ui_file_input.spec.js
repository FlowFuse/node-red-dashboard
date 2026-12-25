const helper = require('node-red-node-test-helper')
const should = require('should') // eslint-disable-line no-unused-vars

const { testData1 } = require('../fixtures/index.js')
const { verifyFlowLoaded, stopServer } = require('../utils.js')

const testFlow1 = testData1.flows
const nodeImports = testData1.getImports(null, ['ui_file_input'])

helper.init(require.resolve('node-red'))

describe('ui-file-input node', function () {
    const nodeId = 'node-ui-file-input'
    let red = null

    beforeEach(function (done) {
        helper.startServer(done)
    })

    afterEach(async function () {
        if (red) {
            delete red.settings.dashboard
            delete red.settings.ui
            red = null
        }
        await helper.unload()
        await stopServer(helper)
    })

    function withSettings (settings = {}) {
        return function (RED) {
            red = RED
            delete RED.settings.dashboard
            delete RED.settings.ui
            if (settings.dashboard) {
                RED.settings.dashboard = settings.dashboard
            }
            if (settings.ui) {
                RED.settings.ui = settings.ui
            }
        }
    }

    function makeFlow (overrides = {}) {
        return [
            {
                id: nodeId,
                type: 'ui-file-input',
                z: 'tab-id',
                name: 'File Input',
                group: 'config-ui-group',
                order: 0,
                width: 0,
                height: 0,
                label: 'Upload',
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

    it('should be loaded and registered with onAction enabled', async function () {
        const flow = makeFlow()
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        should(widget).be.an.Object()
        widget.type.should.equal('ui-file-input')
        widget.hooks.should.have.property('onAction', true)
    })

    it('should default maxFileSize to 1e6 when no setting is configured', async function () {
        await helper.load([withSettings(), ...nodeImports], makeFlow())
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        widget.props.should.have.property('maxFileSize', 1e6)
    })

    it('should use RED.settings.ui.maxHttpBufferSize when dashboard setting is absent', async function () {
        await helper.load([withSettings({ ui: { maxHttpBufferSize: 250000 } }), ...nodeImports], makeFlow())
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        widget.props.should.have.property('maxFileSize', 250000)
    })

    it('should prefer RED.settings.dashboard.maxHttpBufferSize over ui setting', async function () {
        await helper.load([
            withSettings({ dashboard: { maxHttpBufferSize: 500000 }, ui: { maxHttpBufferSize: 250000 } }),
            ...nodeImports
        ], makeFlow())
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        widget.props.should.have.property('maxFileSize', 500000)
    })

    it('should call node.error when group is not configured', async function () {
        await helper.load(nodeImports, makeFlow({ group: 'missing-group' }))
        const fNode = helper.getNode(nodeId)
        fNode.error.called.should.be.true()
        fNode.error.firstCall.args[0].should.equal('No group configured')
    })
})
