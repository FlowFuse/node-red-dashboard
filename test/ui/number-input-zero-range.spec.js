const fs = require('fs')
const path = require('path')
const vm = require('vm')

const should = require('should') // eslint-disable-line no-unused-vars

const componentPath = path.join(__dirname, '../../ui/src/widgets/ui-number-input/UINumberInput.vue')

// Min/max clamping lives in the widget SFC. Load that script the way the dashboard
// runs it, and call the range watcher with the same getProperty contract as main.mjs.
function loadNumberInputComponent () {
    const src = fs.readFileSync(componentPath, 'utf8')
    const match = src.match(/<script>\n([\s\S]*?)\n<\/script>/)
    if (!match) {
        throw new Error('UINumberInput.vue has no options script')
    }
    const script = match[1]
        .replace("import DOMPurify from 'dompurify'\n", 'const DOMPurify = { sanitize: (value) => value }\n')
        .replace("import { VNumberInput } from 'vuetify/lib/components/VNumberInput/VNumberInput'\n", 'const VNumberInput = {}\n')
        .replace("import { mapState } from 'vuex' // eslint-disable-line import/order\n", 'const mapState = () => ({})\n')
        .replace("import { stepPrecision } from './precision.js'\n", 'const stepPrecision = () => 0\n')
        .replace('export default ', 'module.exports = ')
    const sandbox = { module: { exports: {} }, exports: {} }
    vm.runInNewContext(script, sandbox, { filename: componentPath })
    return sandbox.module.exports
}

function numberContext (component, payload, props, state) {
    const sent = []
    const ctx = {
        id: 'node-ui-number-input',
        props: props || {},
        state: state || {},
        messages: {
            'node-ui-number-input': { payload }
        },
        sent,
        send () {
            sent.push(this.value)
        },
        getProperty (property) {
            const config = this.props ? this.props[property] : null
            const value = this.state[property]
            return this.state && property in this.state && value !== null ? value : config
        }
    }
    Object.defineProperty(ctx, 'value', {
        configurable: true,
        enumerable: true,
        get () {
            return component.computed.value.get.call(ctx)
        },
        set (val) {
            component.computed.value.set.call(ctx, val)
        }
    })
    Object.defineProperty(ctx, 'min', {
        configurable: true,
        enumerable: true,
        get () {
            return component.computed.min.call(ctx)
        }
    })
    Object.defineProperty(ctx, 'max', {
        configurable: true,
        enumerable: true,
        get () {
            return component.computed.max.call(ctx)
        }
    })
    return ctx
}

function applyRange (component, payload, props, state) {
    const ctx = numberContext(component, payload, props, state)
    component.watch.rangeAndStep.handler.call(ctx)
    return ctx
}

describe('ui-number-input zero value when min or max changes', function () {
    const component = loadNumberInputComponent()

    it('reads a payload of 0 as the number 0', function () {
        const ctx = numberContext(component, 0, { min: 0, max: 10 })
        ctx.value.should.equal(0)
    })

    it('raises 0 to min and emits the clamped value', function () {
        const ctx = applyRange(component, 0, { min: 5, max: 10 })
        ctx.value.should.equal(5)
        ctx.messages[ctx.id].payload.should.equal(5)
        ctx.sent.should.deepEqual([5])
    })

    it('lowers 0 to max and emits the clamped value', function () {
        const ctx = applyRange(component, 0, { min: -10, max: -1 })
        ctx.value.should.equal(-1)
        ctx.messages[ctx.id].payload.should.equal(-1)
        ctx.sent.should.deepEqual([-1])
    })

    it('emits 0 when the new range still includes it', function () {
        const ctx = applyRange(component, 0, { min: -5, max: 5 })
        ctx.value.should.equal(0)
        ctx.messages[ctx.id].payload.should.equal(0)
        ctx.sent.should.deepEqual([0])
    })

    it('raises 0 to a dynamic min', function () {
        const ctx = applyRange(component, 0, { min: 0, max: 10 }, { min: 2 })
        ctx.min.should.equal(2)
        ctx.value.should.equal(2)
        ctx.sent.should.deepEqual([2])
    })

    it('leaves an empty value unchanged and does not emit', function () {
        for (const payload of [null, '', undefined]) {
            const ctx = applyRange(component, payload, { min: 5, max: 10 })
            should(ctx.value).equal(payload)
            ctx.sent.should.deepEqual([])
        }
    })

    it('does not emit when there is no message yet', function () {
        const ctx = numberContext(component)
        delete ctx.messages[ctx.id]
        component.watch.rangeAndStep.handler.call(ctx)
        should(ctx.value).equal(undefined)
        ctx.sent.should.deepEqual([])
    })

    it('does not clamp or emit a non-numeric payload', function () {
        const ctx = applyRange(component, 'abc', { min: 5, max: 10 })
        ctx.value.should.be.NaN()
        ctx.messages[ctx.id].payload.should.equal('abc')
        ctx.sent.should.deepEqual([])
    })

    it('still raises a positive value that falls below min', function () {
        const ctx = applyRange(component, 3, { min: 5, max: 10 })
        ctx.value.should.equal(5)
        ctx.sent.should.deepEqual([5])
    })

    it('still lowers a positive value that rises above max', function () {
        const ctx = applyRange(component, 12, { min: 0, max: 10 })
        ctx.value.should.equal(10)
        ctx.sent.should.deepEqual([10])
    })

    it('still emits an in-range positive value', function () {
        const ctx = applyRange(component, 4, { min: 0, max: 10 })
        ctx.value.should.equal(4)
        ctx.sent.should.deepEqual([4])
    })
})
