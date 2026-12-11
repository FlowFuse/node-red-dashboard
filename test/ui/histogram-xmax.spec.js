const should = require('should') // eslint-disable-line no-unused-vars

const { histogramBins, histogramBinIndex } = require('../../ui/src/widgets/ui-chart/helpers/histogram.helper.js')

// Drive the histogram bin helpers and return the bars the widget would draw.
function histogram (props, values) {
    const bins = histogramBins(props)
    for (const x of values) {
        const index = histogramBinIndex(props, bins, { x })
        bins[index].count++
    }
    return {
        data: bins.map(b => b.count),
        labels: bins.map(b => b.label)
    }
}

describe('histogram bins when the configured maximum is zero', function () {
    it('draws the bars up to 0 and counts a sample in the bar that contains it', function () {
        // Five bins across [-10, 0]. -1 belongs in the last bar (-2 to 0), not in a bar that runs out to 100.
        const { data, labels } = histogram({ xmin: -10, xmax: 0, bins: 5 }, [-1])
        labels.should.deepEqual(['-10--8', '-8--6', '-6--4', '-4--2', '-2-0'])
        data.should.deepEqual([0, 0, 0, 0, 1])
    })

    it('keeps every sample, including the upper endpoint, inside the bar labelled for it', function () {
        const { data, labels } = histogram({ xmin: -8, xmax: 0, bins: 4 }, [-7, -5, -3, 0])
        labels.should.deepEqual(['-8--6', '-6--4', '-4--2', '-2-0'])
        data.should.deepEqual([1, 1, 1, 1])
    })

    it('still counts a positive range using the fractional bin width', function () {
        const { data, labels } = histogram({ xmin: 0, xmax: 10, bins: 4 }, [2.1])
        labels.should.deepEqual(['0-2.5', '2.5-5', '5-7.5', '7.5-10'])
        data.should.deepEqual([1, 0, 0, 0])
    })
})
