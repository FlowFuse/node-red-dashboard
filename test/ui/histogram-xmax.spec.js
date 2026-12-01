const fs = require('fs')
const path = require('path')
const { runInNewContext } = require('vm')

const should = require('should') // eslint-disable-line no-unused-vars

function loadChartMethods () {
    const source = fs.readFileSync(path.join(__dirname, '../../ui/src/widgets/ui-chart/UIChart.vue'), 'utf8')
    const script = source.match(/<script>([\s\S]*?)<\/script>/)[1]
        .replace(/^import .*$/gm, '')
        .replace('export default', 'module.exports =')
    const component = { exports: {} }
    runInNewContext(script, { module: component, mapState: () => ({}) })
    return component.exports.methods
}

// Drive the real histogram methods with a stub chart and return the bars the widget would draw.
function histogram (props, values) {
    const options = { series: [], xAxis: [{}] }
    const widget = {
        ...loadChartMethods(),
        props: {
            chartType: 'histogram',
            xAxisType: 'bins',
            categoryType: 'none',
            stackSeries: false,
            ...props
        },
        histogram: { labels: [], bins: [] },
        chart: { setOption () {} }
    }
    for (const x of values) {
        widget.addToHistogram({ x, category: 'Series 1' }, options)
    }
    return {
        // Arrays created inside the chart script's vm do not carry the host should.js helpers.
        data: Array.from(options.series[0].data),
        labels: Array.from(options.xAxis[0].data)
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
