const deepMerge = require('lodash.merge')

const datastore = require('../store/data.js')
const statestore = require('../store/state.js')

module.exports = function (RED) {
    function ChartNode (config) {
        const node = this

        // create node in Node-RED
        RED.nodes.createNode(this, config)

        // which group are we rendering this widget
        const group = RED.nodes.getNode(config.group)
        const base = group.getBase()

        // add a chartOptions object into the config
        config.chartOptions = config.chartOptions || {}

        // correct typing
        if (typeof config.xmin !== 'undefined') {
            config.xmin = parseFloat(config.xmin)
        }
        if (typeof config.xmax !== 'undefined') {
            config.xmax = parseFloat(config.xmax)
        }

        node.clearHistory = function () {
            const empty = []
            datastore.save(base, node, empty)
            // emit socket to front end to mimic an incoming message
            base.emit('msg-input:' + node.id, { payload: empty }, node)
        }

        function hasProperty (value, property) {
            const props = property.split('.')
            props.forEach((prop) => {
                if (value) {
                    value = value[prop]
                }
            })
            return typeof value !== 'undefined'
        }

        function getProperty (value, property) {
            const props = property.split('.')
            props.forEach((prop) => {
                if (value) {
                    value = value[prop]
                }
            })
            return value
        }

        /**
         * A JSON series can be an array of keys, e.g. ["temp", "humidity"], or an object
         * that maps each key to the label to show for that series, e.g. { "temp": "Temperature" }
         */
        function isSeriesMap (series) {
            return series !== null && typeof series === 'object' && !Array.isArray(series)
        }

        function getSeriesLabel (series, key) {
            const label = series[key]
            if ((typeof label === 'string' && label !== '') || typeof label === 'number') {
                return String(label)
            }
            // no usable label provided, fall back to the key itself
            return key
        }

        /**
         * Given the config of the chart, clear "old" data points
         */
        function clearOldPoints () {
            const removeOlder = parseFloat(config.removeOlder)
            // only prune if removeOlder > 0
            if (removeOlder > 0) {
                const removeOlderUnit = parseFloat(config.removeOlderUnit)
                const ago = (removeOlder * removeOlderUnit) * 1000 // milliseconds ago
                const cutOff = (new Date()).getTime() - ago
                const filterFn = (msg) => {
                    // msg._datapoint may be a single point or, in the case of multiple series in one msg, an array
                    // if it is an array then all the elements will have the same timestamp so use the first one
                    let timestamp = Array.isArray(msg._datapoint) ? msg._datapoint[0]?.x : msg._datapoint.x
                    // is x already a millisecond timestamp?
                    if (typeof (timestamp) === 'string') {
                        timestamp = (new Date(timestamp)).getTime()
                    }
                    return timestamp > cutOff
                }
                datastore.filter(base, node, filterFn)
            }
        }

        /**
         * For categorical xaxis and types other than histogram then only keep the latest data point for
         * each category in each series
         */
        function clearOldCategoricalPoints () {
            const points = datastore.get(node.id)
            // a Map keeps the order in which each category/series combination first appeared
            const latestSet = new Map()
            for (const item of points) {
                // item._datapoint may be a single point or, e.g. with JSON series, an array of points
                for (const point of [].concat(item._datapoint)) {
                    const { category, x } = point
                    const key = JSON.stringify([category, x]) // a unique key for each category/series combination
                    latestSet.set(key, { item, point })
                }
            }

            // regroup the surviving points by the message they arrived in
            const kept = new Map()
            for (const { item, point } of latestSet.values()) {
                if (!kept.has(item)) {
                    kept.set(item, [])
                }
                kept.get(item).push(point)
            }

            const filtered = Array.from(kept, ([item, live]) => Array.isArray(item._datapoint) ? { ...item, _datapoint: live } : item)
            datastore.save(base, node, filtered)
        }

        // ensure sane defaults
        if (!['msg', 'str', 'property', 'timestamp'].includes(config.xAxisPropertyType)) {
            config.xAxisPropertyType = 'timestamp' // default to 'timestamp'
        }
        if (!['msg', 'property'].includes(config.yAxisPropertyType)) {
            config.yAxisPropertyType = 'property' // default to 'key' for older chart nodes
        }
        if (config.xAxisPropertyType === 'msg' && !config.xAxisProperty) {
            config.xAxisPropertyType = 'property' // msg needs a property to evaluate, default to 'key'
        }
        if (config.yAxisPropertyType === 'msg' && !config.yAxisProperty) {
            config.yAxisPropertyType = 'property' // msg needs a property to evaluate, default to 'key'
        }
        config.xAxisProperty = config.xAxisProperty || ''
        config.yAxisProperty = config.yAxisProperty || ''

        if (!config.interpolation || typeof config.interpolation === 'undefined') {
            config.interpolation = 'linear'
        }

        // if area chart, force stacking, otherwise no stacking if it's not a bar chart
        if (config.chartType === 'area') {
            config.stackSeries = true
        } else if (config.chartType !== 'bar') {
            config.stackSeries = false
        }

        // the editor hides the y property for JSON series and histograms, so any value left in it must be ignored
        const yFromMsg = config.yAxisPropertyType === 'msg' && config.categoryType !== 'json' && config.chartType !== 'histogram'
        // y lives on the msg, and not on msg.payload or under it
        const yOutsidePayload = yFromMsg && !/^payload($|[.[])/.test(config.yAxisProperty)

        function getConfiguredY (msg) {
            try {
                return RED.util.evaluateNodeProperty(config.yAxisProperty, 'msg', node, msg)
            } catch (err) {
                // Node-RED throws when an intermediate property in the path is missing.
                if (!(err instanceof TypeError)) {
                    throw err
                }
            }
        }

        function isDataMsg (msg) {
            // A payload array is the points, unless y comes from a msg property outside payload.
            // An empty payload array is always the clear command.
            if (Array.isArray(msg.payload) && (!msg.payload.length || !yOutsidePayload)) {
                return true
            }

            return yFromMsg
                ? getConfiguredY(msg) != null
                : msg.payload !== undefined
        }

        const evts = {
            // beforeSend will run before messages are sent client-side, as well as before sending on within Node-RED
            // here, we use it to pre-process chart data to format it ready for plotting
            beforeSend: function (msg) {
                const updates = msg.ui_update
                if (updates) {
                    if (typeof updates.chartOptions !== 'undefined') {
                        // merge chart options specified here in with any others previously set
                        const currentOptions = statestore.getProperty(node.id, 'chartOptions') ?? {}
                        // Deep merge new options in with old
                        const mergedOptions = deepMerge(currentOptions, updates.chartOptions)
                        statestore.set(group.getBase(), node, msg, 'chartOptions', mergedOptions)
                        // pass the full set to the clients so they don't need to do the merge
                        msg.ui_update.chartOptions = mergedOptions
                    }
                }

                if (!isDataMsg(msg)) {
                    msg._datapoint = null
                    return msg
                }

                // when y is taken from a msg property, a single value takes y from that property, regardless of
                // what (or whether) msg.payload holds (an object payload still supplies x and the series). A
                // payload array is a single value too when that property is outside payload. This is resolved
                // here, before addToChart, which just adds the y it is given to the chart
                const p = msg.payload
                const msgY = yFromMsg ? getConfiguredY(msg) : undefined
                const payloadPoints = Array.isArray(p) && (!p.length || !yOutsidePayload)
                const single = yFromMsg && (typeof p !== 'object' || Array.isArray(p)) ? msgY : p

                let series = RED.util.evaluateNodeProperty(config.category, config.categoryType, node, msg)
                // if receiving a object payload, the series could be a within the payload
                if (config.categoryType === 'property' && config.category !== '') {
                    series = getProperty(p, config.category)
                }

                // single point or array of data?
                if (payloadPoints) {
                    // array of data
                    msg._datapoint = p.map((point) => {
                        // series available on a msg by msg basis - ensure we check for each msg
                        if (config.categoryType === 'property') {
                            series = getProperty(point, config.category)
                        }
                        return addToChart(point, series)
                    })
                } else {
                    // single point
                    if (config.categoryType === 'json') {
                        // we can produce multiple datapoints from a single object/value here
                        const points = []
                        const keys = isSeriesMap(series) ? Object.keys(series) : series
                        keys.forEach((key) => {
                            if (hasProperty(p, key)) {
                                const datapoint = addToChart(single, key)
                                if (isSeriesMap(series)) {
                                    datapoint.category = getSeriesLabel(series, key)
                                }
                                points.push(datapoint)
                            }
                        })
                        msg._datapoint = points
                    } else {
                        msg._datapoint = addToChart(single, series)
                    }
                }

                function evaluateNodePropertyWithKey (node, msg, payload, property, propertyType) {
                    if (propertyType === 'property' /* AKA key */) {
                        return RED.util.evaluateNodeProperty(property, 'msg', node, payload)
                    }
                    return RED.util.evaluateNodeProperty(property, propertyType, node, msg)
                }

                // function to process a data point being appended to a line/scatter chart
                function addToChart (payload, series) {
                    const datapoint = {}
                    // the key(s) used to read y-values from the payload
                    let keys = series
                    // we group/categorize data by "series"
                    datapoint.category = series
                    if (isSeriesMap(series)) {
                        // read values using the keys, but group them by their labels
                        keys = Object.keys(series)
                        datapoint.category = keys.map((key) => getSeriesLabel(series, key))
                    }

                    // construct our datapoint
                    if (typeof payload === 'number' || typeof payload === 'string') {
                        // do we have an x-property defined - if not, we're assuming time series
                        // since key would attempt to evaluate a property on a number, we don't do evaluation when
                        // x-axis is type is 'key' (only when it's 'msg' or 'str')
                        datapoint.x = config.xAxisPropertyType === 'msg' || config.xAxisPropertyType === 'str'
                            ? evaluateNodePropertyWithKey(node, msg, payload, config.xAxisProperty, config.xAxisPropertyType)
                            : (new Date()).getTime()
                        datapoint.y = payload
                    } else if (typeof payload === 'object') {
                        // let x = evaluateNodePropertyWithKey(node, msg, payload, config.xAxisProperty, config.xAxisPropertyType)
                        let x = null
                        // may have been given an x/y object already
                        // let x = getProperty(payload, config.xAxisProperty)
                        let y = payload.y
                        if (config.xAxisPropertyType === 'timestamp' || config.xAxisProperty === '') {
                            // no property defined, therefore use time
                            x = (new Date()).getTime()
                        } else {
                            // evaluate the x-axis property
                            x = evaluateNodePropertyWithKey(node, msg, payload, config.xAxisProperty, config.xAxisPropertyType)
                        }
                        if (Array.isArray(keys)) {
                            // if the series is an array then y should be an array too, even if only of length 1
                            y = keys.map((key) => {
                                return getProperty(payload, key)
                            })
                        } else {
                            if (config.categoryType === 'json') {
                                // we are using the "series" as a key to get the y value from the payload
                                y = getProperty(payload, series)
                            } else {
                                y = evaluateNodePropertyWithKey(node, msg, payload, config.yAxisProperty, config.yAxisPropertyType)
                            }
                        }
                        datapoint.x = x
                        datapoint.y = y
                    }
                    return datapoint
                }

                return msg
            },
            onInput: function (msg, send, done) {
                // use our own custom onInput in order to store history of msg payloads
                if (!datastore.has(node.id)) {
                    datastore.save(base, node, [])
                }
                // To prevent ui_update messages from deleting old data, skip this section if the msg carries no data
                if (isDataMsg(msg)) {
                    if (Array.isArray(msg.payload) && !msg.payload.length) {
                        // clear history
                        datastore.save(base, node, [])
                    } else {
                        // delete old data if a replace is being performed.
                        // This is the case if msg.action is replace
                        // or the node is configured for replace and this is not being overriden by msg.action set to append
                        if (msg.action === 'replace' || (config.action === 'replace' && msg.action !== 'append')) {
                            // clear our data store as we are replacing data
                            datastore.save(base, node, [])
                        }
                        if (yOutsidePayload || !Array.isArray(msg.payload)) {
                            // one message: a payload array is not the list of points when y is outside payload
                            // quick clone of msg, and store in history
                            datastore.append(base, node, {
                                ...msg
                            })
                        } else {
                            // we have an array in msg.payload, let's split them
                            msg.payload.forEach((p, i) => {
                                const payload = JSON.parse(JSON.stringify(p))
                                const d = msg._datapoint ? msg._datapoint[i] : null
                                const m = {
                                    ...msg,
                                    payload,
                                    _datapoint: d
                                }
                                datastore.append(base, node, m)
                            })
                        }

                        const maxPoints = parseInt(config.removeOlderPoints)

                        if (maxPoints && config.removeOlderPoints) {
                            datastore.keepLatestPerTopic(base, node, maxPoints)
                        }

                        if (config.xAxisType === 'time' && config.removeOlder && config.removeOlderUnit) {
                            // remove any points older than the specified time
                            clearOldPoints()
                        } else if (config.xAxisType === 'category' && config.chartType !== 'histogram') {
                            // for categorical xaxis and types other than histogram then only keep the latest data point for
                            // each category in each series
                            clearOldCategoricalPoints()
                        }
                    }
                }

                send(msg)
            }
        }

        // inform the dashboard UI that we are adding this node
        if (group) {
            group.register(node, config, evts)
        } else {
            node.error('No group configured')
        }
    }

    RED.nodes.registerType('ui-chart', ChartNode)

    // Add HTTP Admin endpoint to permit reset of chart history
    RED.httpAdmin.post('/dashboard/chart/:id/clear', RED.auth.needsPermission('ui-chart.write'), function (req, res) {
        const node = RED.nodes.getNode(req.params.id)
        if (node) {
            if (node.type === 'ui-chart') {
                node.clearHistory()
                res.sendStatus(200)
            } else {
                res.sendStatus(400, 'Requested node is not of type "ui-chart"')
            }
        } else {
            res.sendStatus(404)
        }
    })
}
