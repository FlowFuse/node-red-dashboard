// Bin edges for a histogram, and the index of one sample inside those bins.

function resolveHistogramConfig (props) {
    const minX = props.xmin || 0
    // Numeric 0 is a valid maximum. Fall back only when the value is missing.
    const parsedMax = parseFloat(props.xmax)
    const maxX = Number.isNaN(parsedMax) ? 100 : parsedMax
    const numBins = props.bins || 10
    const binSize = (maxX - minX) / numBins
    return { minX, maxX, numBins, binSize }
}

function histogramBins (props) {
    const bins = []
    const { minX, numBins, binSize } = resolveHistogramConfig(props)
    for (let i = 0; i < numBins; i++) {
        const min = minX + (i * binSize)
        const max = minX + ((i + 1) * binSize)
        bins.push({
            label: `${min}-${max}`,
            min,
            max,
            count: 0
        })
    }
    return bins
}

function histogramBinIndex (props, bins, datapoint) {
    const { minX, binSize } = resolveHistogramConfig(props)
    const estimate = Math.floor((datapoint.x - minX) / binSize)
    const index = Math.max(0, Math.min(estimate, bins.length - 1))
    if (binSize <= 0) {
        return index
    }

    // Floating point rounding can put a sample on the wrong side of a displayed edge.
    if (index > 0 && datapoint.x < bins[index].min) {
        return index - 1
    }
    if (index < bins.length - 1 && datapoint.x >= bins[index].max) {
        return index + 1
    }
    return index
}

export { histogramBins, histogramBinIndex }

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { histogramBins, histogramBinIndex }
    module.exports.default = module.exports
}
