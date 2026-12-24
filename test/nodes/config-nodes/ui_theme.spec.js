const helper = require('node-red-node-test-helper')
const should = require('should') // eslint-disable-line no-unused-vars

const { testData1 } = require('../fixtures/index.js')
const { verifyFlowLoaded, stopServer } = require('../utils.js')

const nodeImports = testData1.getImports(null, [])

helper.init(require.resolve('node-red'))

describe('ui-theme config node', function () {
    beforeEach(function (done) {
        helper.startServer(done)
    })

    afterEach(async function () {
        await helper.unload()
        await stopServer(helper)
    })

    function makeFlow (themeOverrides = {}) {
        return testData1.flows.map(node => {
            if (node.id === 'config-ui-theme') {
                return { ...node, ...themeOverrides }
            }
            return { ...node }
        })
    }

    it('should register with ui-base, copy colors, and apply default sizes', async function () {
        const flow = makeFlow()
        await helper.load(nodeImports, flow)
        verifyFlowLoaded(helper, flow)

        const theme = helper.getNode('config-ui-base').ui.themes.get('config-ui-theme')
        should(theme).be.an.Object()
        theme.colors.should.eql(flow.find(n => n.id === 'config-ui-theme').colors)
        theme.sizes.should.eql({
            pagePadding: '12px',
            groupGap: '12px',
            groupBorderRadius: '4px',
            widgetGap: '12px'
        })
    })

    it('should fill missing size properties while preserving custom sizes', async function () {
        await helper.load(nodeImports, makeFlow({
            sizes: {
                pagePadding: '20px',
                widgetGap: '8px'
            }
        }))

        const theme = helper.getNode('config-ui-base').ui.themes.get('config-ui-theme')
        theme.sizes.should.eql({
            pagePadding: '20px',
            groupGap: '12px',
            groupBorderRadius: '4px',
            widgetGap: '8px'
        })
    })

    it('should load cleanly without a ui-base node in the flow', async function () {
        const themeOnly = [{
            id: 'theme-only',
            type: 'ui-theme',
            name: 'Standalone',
            colors: { primary: '#123456' }
        }]
        await helper.load(nodeImports, themeOnly)
        const themeNode = helper.getNode('theme-only')
        should(themeNode).be.an.Object()
        themeNode.colors.should.eql({ primary: '#123456' })
        themeNode.sizes.should.eql({
            pagePadding: '12px',
            groupGap: '12px',
            groupBorderRadius: '4px',
            widgetGap: '12px'
        })
    })
})
