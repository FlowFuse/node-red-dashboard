/**
 * Turns any value into the string that will be sanitized and rendered with v-html.
 * v-html would stringify a non-string value itself, so do the same here first
 * and let the sanitizer see exactly what the browser will parse.
 * @param {*} value - the value to render
 * @returns {string} the value as a string, '' for null or undefined
 */
function toHtmlString (value) {
    if (value === null || value === undefined) {
        return ''
    }
    if (typeof value === 'string') {
        return value
    }
    try {
        return String(value)
    } catch (_error) {
        // e.g. an object whose toString is not a function
        return ''
    }
}

export { toHtmlString }

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { toHtmlString }
    module.exports.default = module.exports
}
