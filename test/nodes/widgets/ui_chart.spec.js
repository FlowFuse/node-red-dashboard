const { EventEmitter, once } = require('node:events')

const helper = require('node-red-node-test-helper')
const should = require('should') // eslint-disable-line no-unused-vars

const datastore = require('../../../nodes/store/data.js')
const { testData1 } = require('../fixtures/index.js')
const testFlow1 = testData1.flows
const nodeImports = testData1.getImports(null, ['ui_chart'])

helper.init(require.resolve('node-red'))

describe('ui-chart node', function () {
    beforeEach(function (done) {
        helper.startServer(done)
    })

    afterEach(function (done) {
        helper.unload()
        helper.stopServer(done)
    })

    function chartFlow (overrides) {
        return [
            {
                id: 'node-ui-chart',
                type: 'ui-chart',
                z: 'tab-id',
                group: 'config-ui-group',
                name: '',
                label: 'chart',
                order: 0,
                chartType: 'line',
                category: 'topic',
                categoryType: 'msg',
                xAxisProperty: '',
                xAxisPropertyType: 'timestamp',
                xAxisType: 'time',
                yAxisProperty: 'payload',
                yAxisPropertyType: 'msg',
                action: 'append',
                width: 4,
                height: 4,
                wires: [],
                ...overrides
            },
            ...testFlow1
        ]
    }

    async function datapointFor (overrides, msg) {
        const flow = chartFlow(overrides)
        await helper.load(nodeImports, flow)
        const chart = helper.getNode('node-ui-chart')
        const base = helper.getNode('config-ui-base')
        const widget = base.ui.widgets.get('node-ui-chart')
        const out = widget.hooks.beforeSend({ ...msg })
        should(chart).be.an.Object()
        return out._datapoint
    }

    // a bar chart with JSON series that reads x from the payload, so the datapoints it produces are predictable
    function jsonSeriesChart (category) {
        return { chartType: 'bar', category, categoryType: 'json', xAxisProperty: 'year', xAxisPropertyType: 'property', xAxisType: 'category' }
    }

    it('uses msg.payload for a numeric payload by default', async function () {
        const dp = await datapointFor({}, { topic: 'a', payload: 7, value: 3 })
        dp.y.should.equal(7)
    })

    it('uses the configured msg property for the y value when payload is a number', async function () {
        const dp = await datapointFor({ yAxisProperty: 'value', yAxisPropertyType: 'msg' }, { topic: 'a', payload: 7, value: 3 })
        dp.y.should.equal(3)
    })

    it('uses the configured msg property for the y value when payload is a string', async function () {
        const dp = await datapointFor({ yAxisProperty: 'value', yAxisPropertyType: 'msg' }, { topic: 'a', payload: '7', value: 3 })
        dp.y.should.equal(3)
    })

    it('uses the configured msg property for the y value when msg.payload is not set', async function () {
        const dp = await datapointFor({ yAxisProperty: 'value', yAxisPropertyType: 'msg' }, { topic: 'a', value: 3 })
        dp.y.should.equal(3)
    })

    it('uses the configured msg property for the y value when payload is an object', async function () {
        const dp = await datapointFor({ yAxisProperty: 'value', yAxisPropertyType: 'msg', xAxisProperty: 'ts', xAxisPropertyType: 'property' }, { topic: 'a', payload: { y: 7, ts: 123 }, value: 3 })
        dp.y.should.equal(3)
        dp.x.should.equal(123)
    })

    it('stores a point in the datastore when y is a msg property and msg.payload is not set', async function () {
        const flow = chartFlow({ yAxisProperty: 'value', yAxisPropertyType: 'msg' })
        await helper.load(nodeImports, flow)
        const base = helper.getNode('config-ui-base')
        const widget = base.ui.widgets.get('node-ui-chart')
        datastore.save(base, helper.getNode('node-ui-chart'), [])
        const msg = widget.hooks.beforeSend({ topic: 'a', value: 3 })
        await new Promise((resolve) => widget.hooks.onInput(msg, resolve, () => {}))
        const stored = datastore.get('node-ui-chart')
        stored.should.have.length(1)
        stored[0]._datapoint.y.should.equal(3)
    })

    it('does not store a point for a ui_update msg without payload', async function () {
        const flow = chartFlow({ yAxisProperty: 'value', yAxisPropertyType: 'msg' })
        await helper.load(nodeImports, flow)
        const base = helper.getNode('config-ui-base')
        const widget = base.ui.widgets.get('node-ui-chart')
        datastore.save(base, helper.getNode('node-ui-chart'), [])
        const msg = widget.hooks.beforeSend({ topic: 'a', ui_update: { chartOptions: {} } })
        await new Promise((resolve) => widget.hooks.onInput(msg, resolve, () => {}))
        datastore.get('node-ui-chart').should.have.length(0)
    })

    it('stores a point for a msg carrying both a ui_update and a value in the y property', async function () {
        const flow = chartFlow({ yAxisProperty: 'value', yAxisPropertyType: 'msg' })
        await helper.load(nodeImports, flow)
        const base = helper.getNode('config-ui-base')
        const widget = base.ui.widgets.get('node-ui-chart')
        datastore.save(base, helper.getNode('node-ui-chart'), [])
        const msg = widget.hooks.beforeSend({ topic: 'a', value: 3, ui_update: { chartOptions: {} } })
        await new Promise((resolve) => widget.hooks.onInput(msg, resolve, () => {}))
        const stored = datastore.get('node-ui-chart')
        stored.should.have.length(1)
        stored[0]._datapoint.y.should.equal(3)
    })

    it('emits a chart options update when the parent of the configured y property is missing', async function () {
        const flow = chartFlow({ yAxisProperty: 'value.y', yAxisPropertyType: 'msg' })
        await helper.load(nodeImports, flow)
        const chart = helper.getNode('node-ui-chart')
        const base = helper.getNode('config-ui-base')
        const emitter = new EventEmitter()
        base.uiShared.connections['chart-test'] = { id: 'chart-test', emit: emitter.emit.bind(emitter) }
        const history = [{ _datapoint: { x: 1, y: 3, category: 'a' } }]
        datastore.save(base, chart, history)

        const update = { chartOptions: { title: { text: 'Updated' } } }
        const received = once(emitter, 'msg-input:' + chart.id)
        chart.receive({ ui_update: update })
        const [msg] = await received
        msg.ui_update.should.deepEqual(update)
        should(msg._datapoint).equal(null)
        datastore.get(chart.id).should.deepEqual(history)
    })

    it('does not store a point when the configured y msg property is missing or null', async function () {
        const flow = chartFlow({ yAxisProperty: 'value', yAxisPropertyType: 'msg' })
        await helper.load(nodeImports, flow)
        const base = helper.getNode('config-ui-base')
        const widget = base.ui.widgets.get('node-ui-chart')
        datastore.save(base, helper.getNode('node-ui-chart'), [])
        for (const input of [{ payload: 7 }, { payload: 5, value: null }]) {
            const msg = widget.hooks.beforeSend({ topic: 'a', ...input })
            await new Promise((resolve) => widget.hooks.onInput(msg, resolve, () => {}))
            datastore.get('node-ui-chart').should.have.length(0)
            should(msg._datapoint).equal(null)
        }
    })

    it('plots the configured y value when payload is an array and that property is set', async function () {
        const flow = chartFlow({ yAxisProperty: 'value', yAxisPropertyType: 'msg' })
        await helper.load(nodeImports, flow)
        const base = helper.getNode('config-ui-base')
        const widget = base.ui.widgets.get('node-ui-chart')
        for (const payload of [[1, 2], [{ y: 7 }, { y: 8 }]]) {
            datastore.save(base, helper.getNode('node-ui-chart'), [])
            const msg = widget.hooks.beforeSend({ topic: 'a', payload, value: 5 })
            await new Promise((resolve) => widget.hooks.onInput(msg, resolve, () => {}))
            should(Array.isArray(msg._datapoint)).equal(false)
            msg._datapoint.y.should.equal(5)
            const stored = datastore.get('node-ui-chart')
            stored.should.have.length(1)
            stored[0]._datapoint.y.should.equal(5)
        }
    })

    it('does not store a payload array when the configured y msg property is missing or null', async function () {
        const flow = chartFlow({ yAxisProperty: 'value', yAxisPropertyType: 'msg' })
        await helper.load(nodeImports, flow)
        const base = helper.getNode('config-ui-base')
        const widget = base.ui.widgets.get('node-ui-chart')
        datastore.save(base, helper.getNode('node-ui-chart'), [])
        for (const input of [{ payload: [1, 2] }, { payload: [1, 2], value: null }, { payload: [{ y: 7 }, { y: 8 }] }]) {
            const msg = widget.hooks.beforeSend({ topic: 'a', ...input })
            await new Promise((resolve) => widget.hooks.onInput(msg, resolve, () => {}))
            should(msg._datapoint).equal(null)
            datastore.get('node-ui-chart').should.have.length(0)
        }
    })

    it('still plots a numeric payload array when y is msg.payload', async function () {
        const flow = chartFlow({ yAxisProperty: 'payload', yAxisPropertyType: 'msg' })
        await helper.load(nodeImports, flow)
        const base = helper.getNode('config-ui-base')
        const widget = base.ui.widgets.get('node-ui-chart')
        datastore.save(base, helper.getNode('node-ui-chart'), [])
        const msg = widget.hooks.beforeSend({ topic: 'a', payload: [1, 2] })
        await new Promise((resolve) => widget.hooks.onInput(msg, resolve, () => {}))
        msg._datapoint.map((point) => point.y).should.deepEqual([1, 2])
        datastore.get('node-ui-chart').map((point) => point._datapoint.y).should.deepEqual([1, 2])
    })

    it('still plots a numeric payload array when y is nested under payload', async function () {
        const flow = chartFlow({ yAxisProperty: 'payload.y', yAxisPropertyType: 'msg' })
        await helper.load(nodeImports, flow)
        const base = helper.getNode('config-ui-base')
        const widget = base.ui.widgets.get('node-ui-chart')
        datastore.save(base, helper.getNode('node-ui-chart'), [])
        const msg = widget.hooks.beforeSend({ topic: 'a', payload: [1, 2] })
        await new Promise((resolve) => widget.hooks.onInput(msg, resolve, () => {}))
        msg._datapoint.map((point) => point.y).should.deepEqual([1, 2])
        datastore.get('node-ui-chart').map((point) => point._datapoint.y).should.deepEqual([1, 2])
    })

    it('plots one point per JSON series regardless of the configured y msg property', async function () {
        const flow = chartFlow({ category: '["sin","cos"]', categoryType: 'json', yAxisProperty: 'payload.value', yAxisPropertyType: 'msg' })
        await helper.load(nodeImports, flow)
        const base = helper.getNode('config-ui-base')
        const widget = base.ui.widgets.get('node-ui-chart')
        datastore.save(base, helper.getNode('node-ui-chart'), [])
        const msg = widget.hooks.beforeSend({ payload: { sin: 5, cos: 8 } })
        await new Promise((resolve) => widget.hooks.onInput(msg, resolve, () => {}))
        msg._datapoint.map((d) => [d.category, d.y]).should.deepEqual([['sin', 5], ['cos', 8]])
        datastore.get('node-ui-chart').should.have.length(1)
    })

    it('plots a histogram value regardless of the configured y msg property', async function () {
        const dp = await datapointFor({ chartType: 'histogram', xAxisType: 'bins', yAxisProperty: 'value', yAxisPropertyType: 'msg' }, { topic: 'a', payload: 7 })
        dp.y.should.equal(7)
    })

    it('clears chart history with an empty payload array when y is a different msg property', async function () {
        const flow = chartFlow({ yAxisProperty: 'value', yAxisPropertyType: 'msg' })
        await helper.load(nodeImports, flow)
        const chart = helper.getNode('node-ui-chart')
        const base = helper.getNode('config-ui-base')
        const emitter = new EventEmitter()
        base.uiShared.connections['chart-test'] = { id: 'chart-test', emit: emitter.emit.bind(emitter) }
        const history = [{ _datapoint: { x: 1, y: 3, category: 'a' } }]
        datastore.save(base, chart, history)

        const received = once(emitter, 'msg-input:' + chart.id)
        chart.receive({ payload: [] })
        const [msg] = await received
        datastore.get(chart.id).should.have.length(0)
        should(msg._datapoint).deepEqual([])
    })

    it('clears chart history with an empty payload array even when the configured y property is set', async function () {
        const flow = chartFlow({ yAxisProperty: 'value', yAxisPropertyType: 'msg' })
        await helper.load(nodeImports, flow)
        const chart = helper.getNode('node-ui-chart')
        const base = helper.getNode('config-ui-base')
        const emitter = new EventEmitter()
        base.uiShared.connections['chart-test'] = { id: 'chart-test', emit: emitter.emit.bind(emitter) }
        const history = [{ _datapoint: { x: 1, y: 3, category: 'a' } }]
        datastore.save(base, chart, history)

        const received = once(emitter, 'msg-input:' + chart.id)
        chart.receive({ payload: [], value: 5 })
        const [msg] = await received
        datastore.get(chart.id).should.have.length(0)
        should(msg._datapoint).deepEqual([])
    })

    it('names each JSON series after its key when the series is an array of keys', async function () {
        const dp = await datapointFor(jsonSeriesChart('["Q1", "Q2"]'), { payload: { year: 2021, Q1: 115, Q2: 207 } })
        dp.should.deepEqual([
            { category: 'Q1', x: 2021, y: 115 },
            { category: 'Q2', x: 2021, y: 207 }
        ])
    })

    it('names each JSON series with the label given for its key when the series is an object', async function () {
        const dp = await datapointFor(jsonSeriesChart('{ "Q1": "Quarter 1", "Q2": "Quarter 2" }'), { payload: { year: 2021, Q1: 115, Q2: 207 } })
        dp.should.deepEqual([
            { category: 'Quarter 1', x: 2021, y: 115 },
            { category: 'Quarter 2', x: 2021, y: 207 }
        ])
    })

    it('reads nested keys when the JSON series is an object', async function () {
        const dp = await datapointFor(jsonSeriesChart('{ "sensor.temp": "Temperature" }'), { payload: { year: 2021, sensor: { temp: 21.5 } } })
        dp.should.deepEqual([
            { category: 'Temperature', x: 2021, y: 21.5 }
        ])
    })

    it('skips keys missing from the payload when the JSON series is an object', async function () {
        const dp = await datapointFor(jsonSeriesChart('{ "Q1": "Quarter 1", "Q2": "Quarter 2" }'), { payload: { year: 2021, Q2: 207 } })
        dp.should.deepEqual([
            { category: 'Quarter 2', x: 2021, y: 207 }
        ])
    })

    it('names a JSON series after its key when the object has no usable label for it', async function () {
        const dp = await datapointFor(jsonSeriesChart('{ "Q1": "", "Q2": null, "Q3": 3 }'), { payload: { year: 2021, Q1: 115, Q2: 207, Q3: 198 } })
        dp.should.deepEqual([
            { category: 'Q1', x: 2021, y: 115 },
            { category: 'Q2', x: 2021, y: 207 },
            { category: '3', x: 2021, y: 198 }
        ])
    })

    it('uses the labels of a JSON series object for each point of a payload array', async function () {
        const payload = [
            { year: 2021, Q1: 115, Q2: 207 },
            { year: 2022, Q1: 170, Q2: 200 }
        ]
        const dp = await datapointFor(jsonSeriesChart('{ "Q1": "Quarter 1", "Q2": "Quarter 2" }'), { payload })
        dp.should.deepEqual([
            { category: ['Quarter 1', 'Quarter 2'], x: 2021, y: [115, 207] },
            { category: ['Quarter 1', 'Quarter 2'], x: 2022, y: [170, 200] }
        ])
    })

    it('uses the keys of a JSON series array for each point of a payload array', async function () {
        const dp = await datapointFor(jsonSeriesChart('["Q1", "Q2"]'), { payload: [{ year: 2021, Q1: 115, Q2: 207 }] })
        dp.should.deepEqual([
            { category: ['Q1', 'Q2'], x: 2021, y: [115, 207] }
        ])
    })

    async function historyFor (overrides, msgs) {
        const flow = chartFlow(overrides)
        await helper.load(nodeImports, flow)
        const base = helper.getNode('config-ui-base')
        const widget = base.ui.widgets.get('node-ui-chart')
        datastore.save(base, helper.getNode('node-ui-chart'), [])
        for (const input of msgs) {
            const msg = widget.hooks.beforeSend({ ...input })
            await new Promise((resolve) => widget.hooks.onInput(msg, resolve, () => {}))
        }
        return datastore.get('node-ui-chart').flatMap((item) => [].concat(item._datapoint).map((d) => [d.category, d.x, d.y]))
    }

    it('keeps every category in the history of a categorical chart with JSON series', async function () {
        const history = await historyFor(jsonSeriesChart('["Q1", "Q2"]'), [
            { payload: { year: 2021, Q1: 1, Q2: 2 } },
            { payload: { year: 2022, Q1: 3, Q2: 4 } }
        ])
        history.should.deepEqual([['Q1', 2021, 1], ['Q2', 2021, 2], ['Q1', 2022, 3], ['Q2', 2022, 4]])
    })

    it('keeps the latest value of each JSON series and category, in the order the categories first appeared', async function () {
        const history = await historyFor(jsonSeriesChart('["Q1", "Q2"]'), [
            { payload: { year: 2021, Q1: 1, Q2: 2 } },
            { payload: { year: 2022, Q1: 3, Q2: 4 } },
            { payload: { year: 2021, Q1: 5 } }
        ])
        history.should.deepEqual([['Q1', 2021, 5], ['Q2', 2021, 2], ['Q1', 2022, 3], ['Q2', 2022, 4]])
    })
})
