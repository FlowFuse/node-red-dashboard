// Bin edges for a histogram, and the index of one sample inside those bins.

function histogramBins (props) {
    const bins = []
    const minX = props.xmin || 0
    // Numeric 0 is a valid maximum. Fall back only when the value is missing.
    const parsedMax = parseFloat(props.xmax)
    const maxX = Number.isNaN(parsedMax) ? 100 : parsedMax
    const numBins = props.bins || 10
    const binSize = (maxX - minX) / numBins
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
    const binSize = (props.xmax - props.xmin) / props.bins
    return Math.min(Math.floor((datapoint.x - props.xmin) / binSize), bins.length - 1)
}

export { histogramBins, histogramBinIndex }

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { histogramBins, histogramBinIndex }
    module.exports.default = module.exports
}
