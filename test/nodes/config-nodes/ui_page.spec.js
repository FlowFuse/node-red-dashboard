const helper = require('node-red-node-test-helper')
const should = require('should') // eslint-disable-line no-unused-vars

const { testData1 } = require('../fixtures/index.js')
const { verifyFlowLoaded, stopServer } = require('../utils.js')

const nodeImports = testData1.getImports(null, [])

helper.init(require.resolve('node-red'))

describe('ui-page config node', function () {
    beforeEach(function (done) {
        helper.startServer(done)
    })

    afterEach(async function () {
        await helper.unload()
        await stopServer(helper)
    })

    function makeFlow (pageOverrides = {}) {
        return testData1.flows.map(node => {
            if (node.id === 'config-ui-page') {
                return { ...node, ...pageOverrides }
            }
            return { ...node }
        })
    }

    it('should load, register with ui-base, and return base from getBase()', async function () {
        const flow = makeFlow()
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        const base = helper.getNode('config-ui-base')
        const pageNode = helper.getNode('config-ui-page')
        base.ui.pages.has('config-ui-page').should.be.true()
        pageNode.getBase().should.equal(base)
    })

    const disabledCases = [
        { input: undefined, expected: false, label: 'omitted' },
        { input: 'true', expected: true, label: 'string "true"' },
        { input: true, expected: true, label: 'boolean true' },
        { input: 'false', expected: false, label: 'string "false"' },
        { input: false, expected: false, label: 'boolean false' }
    ]

    for (const { input, expected, label } of disabledCases) {
        it(`should normalize disabled when ${label}`, async function () {
            const overrides = input === undefined ? {} : { disabled: input }
            await helper.load(nodeImports, makeFlow(overrides))
            const page = helper.getNode('config-ui-base').ui.pages.get('config-ui-page')
            page.should.have.property('disabled', expected)
        })
    }

    const visibleCases = [
        { input: undefined, expected: true, label: 'omitted' },
        { input: 'true', expected: true, label: 'string "true"' },
        { input: true, expected: true, label: 'boolean true' },
        { input: 'false', expected: false, label: 'string "false"' },
        { input: false, expected: false, label: 'boolean false' }
    ]

    for (const { input, expected, label } of visibleCases) {
        it(`should normalize visible when ${label}`, async function () {
            const overrides = input === undefined ? {} : { visible: input }
            await helper.load(nodeImports, makeFlow(overrides))
            const page = helper.getNode('config-ui-base').ui.pages.get('config-ui-page')
            page.should.have.property('visible', expected)
        })
    }

    it('should apply default breakpoints when omitted', async function () {
        await helper.load(nodeImports, makeFlow())
        const page = helper.getNode('config-ui-base').ui.pages.get('config-ui-page')
        page.breakpoints.should.eql([
            { name: 'Default', px: 0, cols: 3 },
            { name: 'Tablet', px: 576, cols: 6 },
            { name: 'Small Desktop', px: 768, cols: 9 },
            { name: 'Desktop', px: 1024, cols: 12 }
        ])
    })

    it('should preserve custom breakpoints', async function () {
        const custom = [{ name: 'Wide', px: 1400, cols: 16 }]
        await helper.load(nodeImports, makeFlow({ breakpoints: custom }))
        const page = helper.getNode('config-ui-base').ui.pages.get('config-ui-page')
        page.breakpoints.should.eql(custom)
    })

    it('should log node.error when ui-base is missing on self-register and widget register', async function () {
        await helper.load(nodeImports, makeFlow({ ui: 'missing-base' }))
        const pageNode = helper.getNode('config-ui-page')
        pageNode.error.callCount.should.equal(1)

        pageNode.register({ id: 'g1' }, { id: 'w1', name: 'Widget 1' }, {}, {})
        pageNode.error.callCount.should.equal(2)
    })

    it('should deregister itself from ui-base when closed', async function () {
        await helper.load(nodeImports, makeFlow())
        const base = helper.getNode('config-ui-base')
        const pageNode = helper.getNode('config-ui-page')
        base.ui.pages.has('config-ui-page').should.be.true()

        await pageNode.close(true)
        base.ui.pages.has('config-ui-page').should.be.false()
    })
})
