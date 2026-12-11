function decimalPlaces (value) {
    const trimmed = String(value).trim()
    const dot = trimmed.indexOf('.')
    return dot === -1 ? 0 : trimmed.length - dot - 1
}

function roundToStep (value, min, step) {
    const offset = min % step
    const rounded = Math.round((value - offset) / step) * step + offset
    const decimals = Math.max(decimalPlaces(step), decimalPlaces(min))
    return parseFloat(rounded.toFixed(decimals))
}

export { roundToStep }

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { roundToStep }
    module.exports.default = module.exports
}
