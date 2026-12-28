import { color as parseColor } from 'd3'

// Names that exist both in CSS and in the Vuetify palette, where Vuetify's own shade is used
const VUETIFY_NAMES = [
    'black', 'blue', 'brown', 'cyan', 'green', 'grey', 'indigo', 'lime', 'orange',
    'pink', 'purple', 'red', 'teal', 'transparent', 'white', 'yellow'
]

/**
 * Vuetify's color props only read #hex, rgb(), hsl() and var() values as CSS colors. Any other value
 * is turned into a class (e.g. bg-red), so a CSS color name that Vuetify doesn't define has no effect.
 * This converts those names, in any case, to rgb() and returns any other value untouched.
 * @param {*} value - the color set by the user
 * @returns {*} the color to pass to Vuetify
 */
function toVuetifyColor (value) {
    if (typeof value !== 'string' || !/^\s*[a-z]+\s*$/i.test(value) || VUETIFY_NAMES.includes(value)) {
        return value
    }
    return parseColor(value)?.formatRgb() ?? value
}

export { toVuetifyColor }

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { toVuetifyColor }
    module.exports.default = module.exports
}
