const crypto = require('crypto')

const DEFAULT_TTL_MS = 60000

/**
 * Single-use connection tokens that tie a socket connection to the _setup request made before it.
 * _setup issues a connection token and keeps the server's copy of the socket auth against it; the
 * handshake redeems the connection token to get that copy back.
 */
function createConnectionTokenStore ({ ttlMs = DEFAULT_TTL_MS, now = Date.now } = {}) {
    const tokens = new Map() // token -> { auth, expires }

    function prune () {
        const time = now()
        // tokens are kept in the order they were issued, which is also the order they expire in
        for (const [token, entry] of tokens) {
            if (entry.expires > time) { break }
            tokens.delete(token)
        }
    }

    function issue (auth) {
        prune()
        const token = crypto.randomBytes(32).toString('hex')
        // keep what the JSON response to the client carries
        tokens.set(token, { auth: JSON.parse(JSON.stringify(auth || {})), expires: now() + ttlMs })
        return token
    }

    function redeem (token) {
        if (typeof token !== 'string') { return null }
        const entry = tokens.get(token)
        if (!entry) { return null }
        tokens.delete(token)
        return entry.expires > now() ? entry.auth : null
    }

    function size () {
        return tokens.size
    }

    return { issue, redeem, size }
}

/**
 * Socket.IO middleware: a connection must present a connection token from _setup. The auth the client
 * sent is replaced with the server's copy, so later hooks never read client-supplied values.
 */
function connectionTokenMiddleware (store) {
    return function (socket, next) {
        const auth = store.redeem(socket.handshake?.auth?.connectionToken)
        if (!auth) {
            return next(new Error('invalid connection token'))
        }
        socket.handshake.auth = auth
        next()
    }
}

module.exports = { createConnectionTokenStore, connectionTokenMiddleware }
