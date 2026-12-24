const fs = require('fs')
const path = require('path')
const vm = require('vm')

const should = require('should') // eslint-disable-line no-unused-vars

const textInputPath = path.join(__dirname, '../../ui/src/widgets/ui-text-input/UITextInput.vue')
const numberInputPath = path.join(__dirname, '../../ui/src/widgets/ui-number-input/UINumberInput.vue')

function createFakeTimers () {
    let nextId = 1
    const timers = new Map()
    return {
        setTimeout (fn, delay) {
            const id = nextId++
            timers.set(id, { fn, delay })
            return id
        },
        clearTimeout (id) {
            timers.delete(id)
        },
        flush () {
            for (const [id, entry] of Array.from(timers.entries())) {
                timers.delete(id)
                entry.fn()
            }
        },
        pending () {
            return timers.size
        }
    }
}

function createWidgetInstance (filePath, id, initialValue) {
    const fakeTimers = createFakeTimers()
    const src = fs.readFileSync(filePath, 'utf8')
    const match = src.match(/<script>\n([\s\S]*?)\n<\/script>/)
    const script = match[1]
        .replace(/import DOMPurify from 'dompurify'\n/, 'const DOMPurify = { sanitize: (value) => value }\n')
        .replace(/import \{ VNumberInput \} from 'vuetify\/lib\/components\/VNumberInput\/VNumberInput'\n/, 'const VNumberInput = {}\n')
        .replace(/import \{ mapState \} from 'vuex'[^\n]*\n/, 'const mapState = () => ({})\n')
        .replace(/import \{ stepPrecision \} from '\.\/precision\.js'\n/, 'const stepPrecision = () => 0\n')
        .replace('export default ', 'module.exports = ')
    const sandbox = {
        module: { exports: {} },
        exports: {},
        setTimeout: fakeTimers.setTimeout,
        clearTimeout: fakeTimers.clearTimeout,
        window: { removeEventListener () {} }
    }
    vm.runInNewContext(script, sandbox, { filename: filePath })
    const component = sandbox.module.exports

    const emitted = []
    const ctx = {
        id,
        value: initialValue,
        props: {
            sendOnDelay: true,
            delay: 300,
            sendOnEnter: true,
            sendOnBlur: true,
            sendOnClear: true
        },
        delayTimer: null,
        $socket: {
            emit (...args) {
                emitted.push(args)
            }
        },
        onResize () {}
    }

    for (const [name, fn] of Object.entries(component.methods)) {
        ctx[name] = fn.bind(ctx)
    }

    return { component, ctx, emitted, fakeTimers }
}

describe('ui-text-input and ui-number-input debounce timer cleanup', function () {
    const cases = [
        { name: 'UITextInput', filePath: textInputPath, id: 'node-text-1', value: 'hello' },
        { name: 'UINumberInput', filePath: numberInputPath, id: 'node-num-1', value: 42 }
    ]

    for (const { name, filePath, id, value } of cases) {
        describe(name, function () {
            it('cancels pending debounce timer when send() is triggered directly (e.g. onEnter)', function () {
                const { ctx, emitted, fakeTimers } = createWidgetInstance(filePath, id, value)

                ctx.onChange()
                fakeTimers.pending().should.equal(1)

                ctx.onEnter()
                emitted.should.have.length(1)
                emitted[0].should.deepEqual(['widget-change', id, value])
                fakeTimers.pending().should.equal(0)

                fakeTimers.flush()
                emitted.should.have.length(1)
            })
        })
    }
})
