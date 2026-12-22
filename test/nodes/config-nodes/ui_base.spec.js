/* eslint-disable no-template-curly-in-string */
const fs = require('fs')
const http = require('http')
const path = require('path')

const axios = require('axios')
const helper = require('node-red-node-test-helper')
const should = require('should')

// load test 1 standard test data (base, page, group, theme) plus a text widget
const { testData1 } = require('../fixtures/index.js')
const testFlow1 = testData1.flows
const nodeImports = testData1.getImports(null, ['ui_text'])

helper.init(require.resolve('node-red'))

describe('ui-base config node', function () {
    beforeEach(function (done) {
        helper.startServer(done)
    })

    afterEach(function (done) {
        helper.unload()
        helper.stopServer(done)
    })

    describe('reloading a page', function () {
        const dist = path.join(__dirname, '../../../dist')
        const created = []

        // unit tests run without a build, so stand in for the Vite output when it is missing
        before(function () {
            if (!fs.existsSync(path.join(dist, 'index.html'))) {
                const files = {
                    'assets/test-index.js': 'export default 1',
                    'index.html': '<html><head><script type="module" src="./assets/test-index.js"></script></head></html>'
                }
                created.push(fs.mkdirSync(path.join(dist, 'assets'), { recursive: true }))
                for (const [name, content] of Object.entries(files)) {
                    fs.writeFileSync(path.join(dist, name), content)
                    created.push(path.join(dist, name))
                }
            }
        })

        after(function () {
            created.filter(Boolean).reverse().forEach(file => fs.rmSync(file, { recursive: true, force: true }))
        })

        // the test helper keeps the app behind RED.httpNode to itself, so pick it up here
        let httpNode, server, createNodeApi

        beforeEach(function () {
            createNodeApi = helper._registryUtil.createNodeApi
            helper._registryUtil.createNodeApi = function (...args) {
                const red = createNodeApi.apply(this, args)
                httpNode = red.httpNode
                return red
            }
        })

        afterEach(function () {
            helper._registryUtil.createNodeApi = createNodeApi
            server?.close()
        })

        async function loadPage (page) {
            await helper.load(nodeImports, testFlow1)
            server = httpNode.listen(0)
            const url = `http://localhost:${server.address().port}${page}`
            const { data: html } = await axios.get(url)
            return { url, html }
        }

        // resolve the script URL the way a browser does and request it
        async function loadScript (page) {
            const { url, html } = await loadPage(page)
            const src = html.match(/<script type="module"[^>]* src="([^"]+)"/)[1]
            return axios.get(new URL(src, url).href)
        }

        // a <base> would also change how links and anchors in user templates resolve
        it('should not add a <base> tag to a nested page', async function () {
            const { html } = await loadPage('/ui/network/lan')
            html.should.not.match(/<base/)
        })

        for (const page of ['/ui/page1', '/ui/network/lan', '/ui/network/lan/1?a=b']) {
            it(`should load the app script when reloading ${page}`, async function () {
                const res = await loadScript(page)
                res.headers['content-type'].should.match(/javascript/)
            })
        }
    })

    describe('widgets in subflow instances', function () {
        // a subflow with a text widget whose group is set by the subflow instance
        const flow = [
            { id: 'tab-id', type: 'tab', label: 'Flow 1' },
            {
                id: 'subflow-def',
                type: 'subflow',
                name: 'Text Subflow',
                in: [],
                out: [],
                env: [{ name: 'group', type: 'ui-group', value: '', ui: { type: 'conf-types' } }]
            },
            { id: 'subflow-text', type: 'ui-text', z: 'subflow-def', group: '${group}', name: '', label: 'Text', format: '{{msg.payload}}', layout: 'row-spread', x: 200, y: 60, wires: [] },
            {
                id: 'instance-named-order',
                type: 'subflow:subflow-def',
                z: 'tab-id',
                name: 'named order',
                x: 120,
                y: 60,
                wires: [],
                env: [
                    { name: 'group', value: 'config-ui-group', type: 'conf-type' },
                    { name: 'DB2_SF_ORDER', value: '2', type: 'str' }
                ]
            },
            {
                id: 'instance-legacy-order',
                type: 'subflow:subflow-def',
                z: 'tab-id',
                name: 'legacy order',
                x: 120,
                y: 120,
                wires: [],
                env: [
                    { name: 'group', value: 'config-ui-group', type: 'conf-type' },
                    { key: 'DB2_SF_ORDER', value: 1, type: 'str' } // format written by versions <= 1.35.0
                ]
            },
            {
                id: 'instance-no-order',
                type: 'subflow:subflow-def',
                z: 'tab-id',
                name: 'no order',
                x: 120,
                y: 180,
                wires: [],
                env: [
                    { name: 'group', value: 'config-ui-group', type: 'conf-type' }
                ]
            },
            ...testFlow1
        ]

        it('should get the layout order of their subflow instance', async function () {
            await helper.load(nodeImports, flow)
            const base = helper.getNode('config-ui-base')
            const orders = {}
            for (const widget of base.ui.widgets.values()) {
                if (widget.props.subflow) {
                    orders[widget.props.subflow.name] = widget.props.subflow.order
                }
            }
            orders.should.deepEqual({ 'named order': 2, 'legacy order': 1, 'no order': 0 })
        })
    })

    describe('debug view endpoints', function () {
        const textWidget = { id: 'debug-view-text', type: 'ui-text', z: 'tab-id', group: 'config-ui-group', name: '', label: 'Text', format: '{{msg.payload}}', layout: 'row-spread', wires: [] }
        const datastoreEndpoint = `/ui/_debug/datastore/${textWidget.id}`
        const statestoreEndpoint = `/ui/_debug/statestore/${textWidget.id}`

        function flowWithDebugView (allowDebugView) {
            const flow = JSON.parse(JSON.stringify([{ id: 'tab-id', type: 'tab', label: 'Flow 1' }, textWidget, ...testFlow1]))
            if (allowDebugView !== undefined) {
                flow.find(n => n.id === 'config-ui-base').allowDebugView = allowDebugView
            }
            return flow
        }

        // the dashboard is served by Node-RED's httpNode app, not the httpAdmin app that helper.request() targets
        function get (path) {
            const app = helper.getNode('config-ui-base').uiShared.app
            return new Promise((resolve, reject) => {
                const server = http.createServer(app).listen(0, '127.0.0.1', () => {
                    http.get({ host: '127.0.0.1', port: server.address().port, path }, (res) => {
                        let data = ''
                        res.on('data', (chunk) => { data += chunk })
                        res.on('end', () => {
                            server.close()
                            resolve({ status: res.statusCode, body: res.statusCode === 200 && data ? JSON.parse(data) : undefined })
                        })
                    }).on('error', (err) => {
                        server.close()
                        reject(err)
                    })
                })
            })
        }

        it('should serve the debug endpoints for dashboards created before the option existed', async function () {
            await helper.load(nodeImports, flowWithDebugView())
            const base = helper.getNode('config-ui-base')
            base.ui.dashboards.get('config-ui-base').should.have.property('allowDebugView', true)
            base.stores.data.save(base, helper.getNode(textWidget.id), { payload: 'hello' })

            const datastore = await get(datastoreEndpoint)
            datastore.should.have.property('status', 200)
            datastore.body.should.have.property('payload', 'hello')
            should(await get(statestoreEndpoint)).have.property('status', 200)
        })

        it('should serve the debug endpoints when the Debug View is allowed', async function () {
            await helper.load(nodeImports, flowWithDebugView(true))
            should(await get(datastoreEndpoint)).have.property('status', 200)
            should(await get(statestoreEndpoint)).have.property('status', 200)
        })

        it('should not serve the debug endpoints when the Debug View is not allowed', async function () {
            await helper.load(nodeImports, flowWithDebugView(false))
            should(await get(datastoreEndpoint)).have.property('status', 404)
            should(await get(statestoreEndpoint)).have.property('status', 404)
        })

        it('should follow the option when the ui-base is redeployed', async function () {
            await helper.load(nodeImports, flowWithDebugView(true))
            should(await get(datastoreEndpoint)).have.property('status', 200)

            await helper.setFlows(flowWithDebugView(false), 'nodes')
            should(await get(datastoreEndpoint)).have.property('status', 404)

            await helper.setFlows(flowWithDebugView(true), 'nodes')
            should(await get(datastoreEndpoint)).have.property('status', 200)
        })
    })

    describe('connection tokens', function () {
        const { io } = require('socket.io-client')

        let sockets = []
        let red = null

        // runs before the dashboard nodes are registered, so they see these plugins and settings
        function withRuntime ({ plugins = [], dashboard } = {}) {
            return function (RED) {
                red = RED
                RED.plugins.getByType = (type) => type === 'node-red-dashboard-2' ? plugins : []
                RED.settings.httpNodeRoot = '/' // _setup builds the socket path from it
                if (dashboard) {
                    RED.settings.dashboard = dashboard
                }
            }
        }

        async function load (runtime) {
            await helper.load([withRuntime(runtime), ...nodeImports], JSON.parse(JSON.stringify(testFlow1)))
            return helper.getNode('config-ui-base').uiShared
        }

        // the dashboard is served by Node-RED's httpNode app, not the httpAdmin app that helper.request() targets
        function setup () {
            const app = helper.getNode('config-ui-base').uiShared.app
            return new Promise((resolve, reject) => {
                const server = http.createServer(app).listen(0, '127.0.0.1', () => {
                    http.get({ host: '127.0.0.1', port: server.address().port, path: '/ui/_setup' }, (res) => {
                        let data = ''
                        res.on('data', (chunk) => { data += chunk })
                        res.on('end', () => {
                            server.close()
                            resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(data) })
                        })
                    }).on('error', (err) => {
                        server.close()
                        reject(err)
                    })
                })
            })
        }

        // resolves with 'connected' or the connect_error message
        function connect (auth) {
            return new Promise((resolve) => {
                const socket = io(helper.url(), { path: '/ui/socket.io', reconnection: false, auth })
                sockets.push(socket)
                socket.on('connect', () => resolve('connected'))
                socket.on('connect_error', (err) => resolve(err.message))
            })
        }

        afterEach(function () {
            sockets.forEach(socket => socket.close())
            sockets = []
            if (red) {
                delete red.settings.dashboard
                delete red.settings.httpNodeRoot
                red = null
            }
        })

        it('should return a connection token from _setup', async function () {
            await load()
            const res = await setup()
            res.should.have.property('status', 200)
            res.headers.should.have.property('cache-control', 'no-store')
            res.body.socketio.path.should.endWith('/ui/socket.io')
            res.body.socketio.auth.connectionToken.should.be.a.String()
        })

        it('should return a different connection token on each _setup call', async function () {
            await load()
            const first = await setup()
            const second = await setup()
            first.body.socketio.auth.connectionToken.should.not.equal(second.body.socketio.auth.connectionToken)
        })

        it('should keep the auth returned by plugins against the connection token', async function () {
            const plugin = { hooks: { onSetup: () => ({ socketio: { path: '/ui/socket.io', withCredentials: true, auth: { user: { userId: 'real' } } } }) } }
            const uiShared = await load({ plugins: [plugin] })
            const { body } = await setup()
            body.socketio.should.have.property('withCredentials', true)
            body.socketio.auth.user.should.eql({ userId: 'real' })
            body.socketio.auth.connectionToken.should.be.a.String()
            uiShared.connectionTokens.redeem(body.socketio.auth.connectionToken).should.eql({ user: { userId: 'real' } })
        })

        it('should keep an empty auth against the connection token when no plugin provides one', async function () {
            const uiShared = await load()
            const { body } = await setup()
            uiShared.connectionTokens.redeem(body.socketio.auth.connectionToken).should.eql({})
        })

        it('should refuse a socket without a connection token', async function () {
            await load()
            should(await connect({ user: { role: 'owner' } })).equal('invalid connection token')
        })

        it('should refuse a socket without a connection token when a custom ioMiddleware is configured', async function () {
            let ran = 0
            await load({ dashboard: { ioMiddleware: (socket, next) => { ran++; next() } } })
            should(await connect({ user: { role: 'owner' } })).equal('invalid connection token')
            ran.should.equal(0)
        })

        it('should still run a custom ioMiddleware for a socket with a valid connection token', async function () {
            let ran = 0
            await load({ dashboard: { ioMiddleware: [(socket, next) => { ran++; next() }] } })
            const { body } = await setup()
            should(await connect(body.socketio.auth)).equal('connected')
            ran.should.equal(1)
        })

        it('should add a connection token when a plugin replaces the socketio config without any auth', async function () {
            const plugin = { hooks: { onSetup: () => ({ socketio: { path: '/ui/socket.io' } }) } }
            await load({ plugins: [plugin] })
            const { body } = await setup()
            should(await connect(body.socketio.auth)).equal('connected')
        })

        it('should serve _setup when a plugin returns auth that holds functions', async function () {
            const plugin = { hooks: { onSetup: () => ({ socketio: { path: '/ui/socket.io', auth: { user: { userId: 'real', save () {} } } } }) } }
            const uiShared = await load({ plugins: [plugin] })
            const res = await setup()
            res.should.have.property('status', 200)
            uiShared.connectionTokens.redeem(res.body.socketio.auth.connectionToken).should.eql({ user: { userId: 'real' } })
        })

        it('should accept a socket with a valid connection token, once', async function () {
            await load()
            const { body } = await setup()
            should(await connect(body.socketio.auth)).equal('connected')
            should(await connect(body.socketio.auth)).equal('invalid connection token')
        })

        it('should give later hooks the auth kept on the server, not the one the client sent', async function () {
            const plugin = { hooks: { onSetup: () => ({ socketio: { path: '/ui/socket.io', auth: { user: { userId: 'real', role: 'viewer' } } } }) } }
            const uiShared = await load({ plugins: [plugin] })
            const { body } = await setup()
            should(await connect({ connectionToken: body.socketio.auth.connectionToken, user: { userId: 'forged', role: 'owner' } })).equal('connected')
            const [conn] = Object.values(uiShared.connections)
            conn.handshake.auth.should.eql({ user: { userId: 'real', role: 'viewer' } })
        })
    })

    describe('deprecated sizer endpoint', function () {
        const endpoint = '/dashboard/api/v1/deprecated-sizer'

        function deprecationWarnings () {
            return helper.log().args
                .map(args => args[0])
                .filter(event => event.level === helper.log().WARN && String(event.msg).includes('is deprecated'))
                .map(event => event.msg)
        }

        beforeEach(async function () {
            await helper.load(nodeImports, testFlow1)
        })

        it('should reject an unknown sizer name', async function () {
            await helper.request().post(endpoint).send({ name: 'notASizer', type: 'unknown-name-node' }).expect(400)
            deprecationWarnings().should.have.length(0)
        })

        it('should log once per sizer name and node type', async function () {
            await helper.request().post(endpoint).send({ name: 'elementSizer', type: 'once-node-a' }).expect(204)
            await helper.request().post(endpoint).send({ name: 'elementSizer', type: 'once-node-a' }).expect(204)
            await helper.request().post(endpoint).send({ name: 'elementSizerByNum', type: 'once-node-a' }).expect(204)
            await helper.request().post(endpoint).send({ name: 'elementSizer', type: 'once-node-b' }).expect(204)
            deprecationWarnings().should.deepEqual([
                '[@flowfuse/node-red-dashboard] $.fn.elementSizer is deprecated and will be removed, use $.fn.ffElementSizer instead (used by "once-node-a")',
                '[@flowfuse/node-red-dashboard] $.fn.elementSizerByNum is deprecated and will be removed, use $.fn.ffElementSizerByNum instead (used by "once-node-a")',
                '[@flowfuse/node-red-dashboard] $.fn.elementSizer is deprecated and will be removed, use $.fn.ffElementSizer instead (used by "once-node-b")'
            ])
        })

        it('should log without a node type when none is sent', async function () {
            await helper.request().post(endpoint).send({ name: 'elementSizer' }).expect(204)
            deprecationWarnings().should.deepEqual([
                '[@flowfuse/node-red-dashboard] $.fn.elementSizer is deprecated and will be removed, use $.fn.ffElementSizer instead'
            ])
        })

        it('should stop logging new node types after 100 have been reported', async function () {
            for (let i = 0; i < 100; i++) {
                await helper.request().post(endpoint).send({ name: 'elementSizer', type: `cap-node-${i}` }).expect(204)
            }
            helper.log().resetHistory()
            await helper.request().post(endpoint).send({ name: 'elementSizer', type: 'cap-node-over' }).expect(204)
            deprecationWarnings().should.have.length(0)
        })
    })
})
