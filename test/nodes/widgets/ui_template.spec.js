const helper = require('node-red-node-test-helper')
const should = require('should') // eslint-disable-line no-unused-vars

const datastore = require('../../../nodes/store/data.js')
const statestore = require('../../../nodes/store/state.js')
const { testData1 } = require('../fixtures/index.js')
const { verifyFlowLoaded } = require('../utils.js')

const testFlow1 = testData1.flows
const nodeImports = testData1.getImports(null, ['ui_template'])

helper.init(require.resolve('node-red'))

describe('ui-template node', function () {
    const nodeId = 'node-ui-template'

    beforeEach(function (done) {
        helper.startServer(done)
    })

    afterEach(async function () {
        statestore.reset(nodeId)
        datastore.clear(nodeId)
        await helper.unload()
        await new Promise((resolve) => helper.stopServer(resolve))
    })

    function makeFlow (overrides = {}) {
        return [
            {
                id: 'node-ui-template',
                type: 'ui-template',
                z: 'tab-id',
                name: 'Template',
                group: 'config-ui-group',
                page: 'config-ui-page',
                ui: 'config-ui-base',
                order: 0,
                width: 0,
                height: 0,
                head: '',
                format: '<div>hello</div>',
                templateScope: 'local',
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

    const scopeCases = [
        { scope: 'local', expected: { group: 'config-ui-group', page: '', ui: '' } },
        { scope: 'widget:page', expected: { group: '', page: 'config-ui-page', ui: '' } },
        { scope: 'widget:ui', expected: { group: '', page: '', ui: 'config-ui-base' } },
        { scope: 'page:style', expected: { group: '', page: 'config-ui-page', ui: '' } },
        { scope: 'site:style', expected: { group: '', page: '', ui: 'config-ui-base' } }
    ]

    for (const { scope, expected } of scopeCases) {
        it(`should register and normalize fields for ${scope} scope`, async function () {
            const flow = makeFlow({ templateScope: scope })
            await helper.load(nodeImports, flow)
            verifyFlowLoaded(helper, flow)

            const base = helper.getNode('config-ui-base')
            const widget = base.ui.widgets.get('node-ui-template')
            should(widget).be.an.Object()
            widget.type.should.equal('ui-template')
            widget.props.should.have.property('group', expected.group)
            widget.props.should.have.property('page', expected.page)
            widget.props.should.have.property('ui', expected.ui)
            widget.hooks.should.have.property('onAction', true)
        })
    }

    it('should default passthru to true when undefined', async function () {
        await helper.load(nodeImports, makeFlow())
        const widget = helper.getNode('config-ui-base').ui.widgets.get('node-ui-template')
        widget.props.should.have.property('passthru', true)
    })

    it('should preserve explicit passthru false', async function () {
        await helper.load(nodeImports, makeFlow({ passthru: false }))
        const widget = helper.getNode('config-ui-base').ui.widgets.get('node-ui-template')
        widget.props.should.have.property('passthru', false)
    })

    for (const scope of ['local', 'widget:page', 'widget:ui', 'site:style']) {
        it(`should persist msg.ui_update.format in statestore for ${scope} scope`, async function () {
            await helper.load(nodeImports, makeFlow({ templateScope: scope }))
            const widget = helper.getNode('config-ui-base').ui.widgets.get('node-ui-template')
            const msg = { payload: 'test', ui_update: { format: '<p>updated</p>' } }
            const out = widget.hooks.beforeSend(msg)
            out.should.equal(msg)
            statestore.getProperty('node-ui-template', 'format').should.equal('<p>updated</p>')
        })
    }
})
