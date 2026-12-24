const helper = require('node-red-node-test-helper')
const should = require('should') // eslint-disable-line no-unused-vars

const datastore = require('../../../nodes/store/data.js')
const statestore = require('../../../nodes/store/state.js')
const { testData1 } = require('../fixtures/index.js')
const { verifyFlowLoaded } = require('../utils.js')

const testFlow1 = testData1.flows
const nodeImports = testData1.getImports(null, ['ui_form'])

helper.init(require.resolve('node-red'))

describe('ui-form node', function () {
    const nodeId = 'node-ui-form'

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
                id: nodeId,
                type: 'ui-form',
                z: 'tab-id',
                name: 'Form',
                group: 'config-ui-group',
                label: 'My Form',
                order: 0,
                width: 0,
                height: 0,
                options: [],
                formValue: {},
                payload: '',
                submit: 'submit',
                cancel: 'cancel',
                topic: 'form/submitted',
                topicType: 'str',
                passthru: true,
                wires: [['helper-node']],
                ...overrides
            },
            {
                id: 'helper-node',
                type: 'helper'
            },
            {
                id: 'helper-node-complete',
                type: 'helper'
            },
            {
                id: 'node-on-complete',
                type: 'complete',
                z: 'tab-id',
                name: '',
                scope: [nodeId],
                uncaught: false,
                wires: [['helper-node-complete']]
            },
            ...testFlow1
        ]
    }

    it('should be loaded, registered with onAction, and force passthru to false', async function () {
        const flow = makeFlow()
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        const base = helper.getNode('config-ui-base')
        const widget = base.ui.widgets.get(nodeId)
        should(widget).be.an.Object()
        widget.type.should.equal('ui-form')
        widget.props.should.have.property('passthru', false)
        widget.hooks.should.have.property('onAction', true)

        await new Promise((resolve, reject) => {
            let msgSent = false
            helper.getNode('helper-node').on('input', () => {
                msgSent = true
            })
            helper.getNode('helper-node-complete').on('input', () => {
                setImmediate(() => {
                    try {
                        msgSent.should.be.false()
                        resolve()
                    } catch (err) {
                        reject(err)
                    }
                })
            })
            helper.getNode(nodeId).receive({ payload: { a: 1 } })
        })
    })

    it('should evaluate static str topic on submit events', async function () {
        await helper.load(nodeImports, makeFlow({ topic: 'form/submitted', topicType: 'str' }))
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        const msg = await widget.hooks.beforeSend({ _event: 'submit', payload: { a: 1 } })
        msg.should.have.property('topic', 'form/submitted')
    })

    it('should evaluate msg topic from datastore on submit events', async function () {
        await helper.load(nodeImports, makeFlow({ topic: 'savedTopic', topicType: 'msg' }))
        const base = helper.getNode('config-ui-base')
        const widget = base.ui.widgets.get(nodeId)
        datastore.save(base, helper.getNode(nodeId), { savedTopic: 'from-ds' })
        const msg = await widget.hooks.beforeSend({ _event: 'submit', payload: { a: 1 } })
        msg.should.have.property('topic', 'from-ds')
    })

    it('should fall back to empty topic when msg topic key is missing', async function () {
        await helper.load(nodeImports, makeFlow({ topic: 'missingKey', topicType: 'msg' }))
        const base = helper.getNode('config-ui-base')
        const widget = base.ui.widgets.get(nodeId)
        datastore.save(base, helper.getNode(nodeId), {})
        const msg = await widget.hooks.beforeSend({ _event: 'submit', payload: { a: 1 } })
        msg.should.have.property('topic', '')
    })

    it('should leave topic unchanged when _event is not submit', async function () {
        await helper.load(nodeImports, makeFlow({ topic: 'form/submitted', topicType: 'str' }))
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        const msg = await widget.hooks.beforeSend({ payload: { a: 1 }, topic: 'original' })
        msg.should.have.property('topic', 'original')
    })

    it('should persist ui_update label, options, and dropdownOptions in statestore', async function () {
        await helper.load(nodeImports, makeFlow())
        const widget = helper.getNode('config-ui-base').ui.widgets.get(nodeId)
        const options = [{ label: 'Name', key: 'name', type: 'text' }]
        const dropdownOptions = [{ label: 'One', value: 1 }]

        await widget.hooks.beforeSend({ ui_update: { label: 'Updated Form', options, dropdownOptions } })

        statestore.getProperty(nodeId, 'label').should.equal('Updated Form')
        statestore.getProperty(nodeId, 'options').should.eql(options)
        statestore.getProperty(nodeId, 'dropdownOptions').should.eql(dropdownOptions)
    })

    it('should call node.error when group is not configured', async function () {
        await helper.load(nodeImports, makeFlow({ group: 'missing-group' }))
        const fNode = helper.getNode(nodeId)
        fNode.error.called.should.be.true()
        fNode.error.firstCall.args[0].should.equal('No group configured')
    })
})
