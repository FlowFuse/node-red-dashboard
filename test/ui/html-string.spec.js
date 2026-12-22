const should = require('should') // eslint-disable-line no-unused-vars

const { toHtmlString } = require('../../ui/src/util/html-string.js')

describe('toHtmlString', function () {
    it('returns a string unchanged', function () {
        toHtmlString('<b>bold</b>').should.equal('<b>bold</b>')
    })

    it('returns an empty string for null and undefined', function () {
        toHtmlString(null).should.equal('')
        toHtmlString(undefined).should.equal('')
    })

    it('turns numbers and booleans into the text v-html would show', function () {
        toHtmlString(0).should.equal('0')
        toHtmlString(12.5).should.equal('12.5')
        toHtmlString(false).should.equal('false')
    })

    it('turns an array into the joined string v-html would parse', function () {
        toHtmlString(['<i>a</i>', 'b']).should.equal('<i>a</i>,b')
    })

    it('always returns a string, so the sanitizer never skips a value', function () {
        for (const value of [['<i>x</i>'], { a: 1 }, [[1], [2]], 1n]) {
            toHtmlString(value).should.be.a.String()
        }
    })

    it('returns an empty string when the value cannot be turned into a string', function () {
        toHtmlString({ toString: 'not a function' }).should.equal('')
        toHtmlString(Object.create(null)).should.equal('')
    })
})
