const should = require('should') // eslint-disable-line no-unused-vars

const { histogramBins, histogramBinIndex } = require('../../ui/src/widgets/ui-chart/helpers/histogram.helper.js')

describe('histogramBinIndex defaults and bounds', function () {
    it('applies the same default xmin, xmax, and bins as histogramBins when omitted', function () {
        const props = {}
        const bins = histogramBins(props)
        const index = histogramBinIndex(props, bins, { x: 25 })
        index.should.equal(2)
    })

    it('falls back to defaults when xmin and xmax are NaN', function () {
        const props = { xmin: NaN, xmax: NaN, bins: 5 }
        const bins = histogramBins(props)
        const index = histogramBinIndex(props, bins, { x: 45 })
        index.should.equal(2)
    })

    it('clamps samples below xmin to the first bin instead of returning a negative index', function () {
        const props = { xmin: 0, xmax: 100, bins: 10 }
        const bins = histogramBins(props)
        const index = histogramBinIndex(props, bins, { x: -5 })
        index.should.equal(0)
    })
})
