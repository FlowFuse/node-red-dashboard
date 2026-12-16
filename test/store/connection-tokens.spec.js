const should = require('should') // eslint-disable-line no-unused-vars

const { createConnectionTokenStore, connectionTokenMiddleware } = require('../../nodes/store/connection-tokens.js')

describe('connection token store', function () {
    it('redeems a connection token once and returns the stored auth', function () {
        const store = createConnectionTokenStore()
        const connectionToken = store.issue({ user: { userId: 'u1', role: 'owner' } })
        connectionToken.should.be.a.String()
        connectionToken.length.should.be.aboveOrEqual(40)
        store.redeem(connectionToken).should.eql({ user: { userId: 'u1', role: 'owner' } })
        should(store.redeem(connectionToken)).be.null()
    })
    it('stores a copy, so later changes to the issued object do not leak in', function () {
        const store = createConnectionTokenStore()
        const auth = { user: { role: 'viewer' } }
        const connectionToken = store.issue(auth)
        auth.user.role = 'owner'
        store.redeem(connectionToken).user.role.should.equal('viewer')
    })
    it('issues independent connection tokens', function () {
        const store = createConnectionTokenStore()
        const a = store.issue({ n: 1 })
        const b = store.issue({ n: 2 })
        a.should.not.equal(b)
        store.redeem(b).should.eql({ n: 2 })
        store.redeem(a).should.eql({ n: 1 })
    })
    it('refuses an expired connection token and prunes it on the next issue', function () {
        let t = 1000
        const store = createConnectionTokenStore({ ttlMs: 60000, now: () => t })
        const connectionToken = store.issue({})
        t += 60001
        should(store.redeem(connectionToken)).be.null()
        const old = store.issue({})
        t += 60001
        store.issue({})
        store.size().should.equal(1)
        should(store.redeem(old)).be.null()
    })
    it('stores what a JSON response would carry, so auth with functions does not throw', function () {
        const store = createConnectionTokenStore()
        const connectionToken = store.issue({ user: { id: 1, save () {}, toJSON () { return { id: 1, safe: true } } } })
        store.redeem(connectionToken).should.eql({ user: { id: 1, safe: true } })
    })
    it('prunes only the connection tokens that have expired', function () {
        let t = 1000
        const store = createConnectionTokenStore({ ttlMs: 60000, now: () => t })
        const first = store.issue({ n: 1 })
        t += 30000
        const second = store.issue({ n: 2 })
        t += 30001
        store.issue({ n: 3 })
        store.size().should.equal(2)
        should(store.redeem(first)).be.null()
        store.redeem(second).should.eql({ n: 2 })
    })
    it('refuses hostile connection token values without throwing', function () {
        const store = createConnectionTokenStore()
        store.issue({})
        for (const bad of [undefined, null, '', 0, 42, {}, [], ['x'], 'x'.repeat(1024 * 1024), '__proto__', 'constructor']) {
            should(store.redeem(bad)).be.null()
        }
    })
})

describe('connection token middleware', function () {
    function run (store, auth) {
        const socket = { handshake: { auth } }
        let result
        connectionTokenMiddleware(store)(socket, (err) => { result = err || null })
        return { socket, err: result }
    }
    it('replaces client auth with the stored auth', function () {
        const store = createConnectionTokenStore()
        const connectionToken = store.issue({ user: { userId: 'real', role: 'viewer' } })
        const { socket, err } = run(store, { connectionToken, user: { userId: 'forged', role: 'owner' } })
        should(err).be.null()
        socket.handshake.auth.should.eql({ user: { userId: 'real', role: 'viewer' } })
    })
    it('refuses a handshake with no connection token', function () {
        const { err } = run(createConnectionTokenStore(), { user: { role: 'owner' } })
        err.should.be.an.Error()
        err.message.should.equal('invalid connection token')
    })
    it('refuses a handshake with no auth object at all', function () {
        const socket = { handshake: {} }
        let err
        connectionTokenMiddleware(createConnectionTokenStore())(socket, (e) => { err = e })
        err.message.should.equal('invalid connection token')
    })
    it('refuses a reused connection token', function () {
        const store = createConnectionTokenStore()
        const connectionToken = store.issue({})
        should(run(store, { connectionToken }).err).be.null()
        run(store, { connectionToken }).err.message.should.equal('invalid connection token')
    })
})
