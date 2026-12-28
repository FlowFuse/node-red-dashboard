const fs = require('fs')
const path = require('path')
const vm = require('vm')

const should = require('should') // eslint-disable-line no-unused-vars

const textInputPath = path.join(__dirname, '../../ui/src/widgets/ui-text-input/UITextInput.vue')
const notificationPath = path.join(__dirname, '../../ui/src/widgets/ui-notification/UINotification.vue')

function loadSfc (filePath) {
    const src = fs.readFileSync(filePath, 'utf8')
    const templateMatch = src.match(/<template>\n([\s\S]*?)\n<\/template>/)
    const scriptMatch = src.match(/<script>\n([\s\S]*?)\n<\/script>/)
    if (!templateMatch || !scriptMatch) {
        throw new Error(`${path.basename(filePath)} is missing <template> or <script>`)
    }
    const script = scriptMatch[1]
        .replace("import DOMPurify from 'dompurify'\n", 'const DOMPurify = { sanitize: (value) => value }\n')
        .replace(/import \{ mapState \} from 'vuex'.*\n/, 'const mapState = () => ({})\n')
        .replace("import { toVuetifyColor } from '../../util/vuetify-color.js'\n", 'const toVuetifyColor = (value) => value\n')
        .replace('export default ', 'module.exports = ')
    const sandbox = { module: { exports: {} }, exports: {} }
    vm.runInNewContext(script, sandbox, { filename: filePath })
    return {
        template: templateMatch[1],
        component: sandbox.module.exports
    }
}

describe('IME composition Enter handling in UI input widgets', function () {
    describe('UITextInput', function () {
        const { template, component } = loadSfc(textInputPath)

        it('listens for @keydown.enter instead of @keyup.enter on v-text-field', function () {
            template.should.containEql('@keydown.enter="onEnter"')
            template.should.not.containEql('@keyup.enter')
        })

        it('ignores Enter during IME composition (isComposing: true)', function () {
            let sent = 0
            const ctx = {
                props: { sendOnEnter: true },
                send () { sent++ }
            }
            component.methods.onEnter.call(ctx, { isComposing: true, keyCode: 13 })
            sent.should.equal(0)
        })

        it('ignores Enter with IME Process keyCode 229', function () {
            let sent = 0
            const ctx = {
                props: { sendOnEnter: true },
                send () { sent++ }
            }
            component.methods.onEnter.call(ctx, { isComposing: false, keyCode: 229 })
            sent.should.equal(0)
        })

        it('sends once while Enter is held down (repeat: true)', function () {
            let sent = 0
            const ctx = {
                props: { sendOnEnter: true },
                send () { sent++ }
            }
            component.methods.onEnter.call(ctx, { isComposing: false, keyCode: 13, repeat: false })
            component.methods.onEnter.call(ctx, { isComposing: false, keyCode: 13, repeat: true })
            component.methods.onEnter.call(ctx, { isComposing: false, keyCode: 13, repeat: true })
            sent.should.equal(1)
        })

        it('sends on normal Enter when sendOnEnter is enabled', function () {
            let sent = 0
            const ctx = {
                props: { sendOnEnter: true },
                send () { sent++ }
            }
            component.methods.onEnter.call(ctx, { isComposing: false, keyCode: 13 })
            sent.should.equal(1)
        })

        it('does not send on normal Enter when sendOnEnter is disabled', function () {
            let sent = 0
            const ctx = {
                props: { sendOnEnter: false },
                send () { sent++ }
            }
            component.methods.onEnter.call(ctx, { isComposing: false, keyCode: 13 })
            sent.should.equal(0)
        })
    })

    describe('UINotification', function () {
        const { template, component } = loadSfc(notificationPath)

        it('delegates @keydown.enter on the prompt input to onInputEnter', function () {
            template.should.containEql('@keydown.enter="onInputEnter"')
            template.should.not.containEql('@keydown.enter="close(\'confirm_clicked\')"')
        })

        it('ignores Enter during IME composition (isComposing: true)', function () {
            const closed = []
            const ctx = {
                close (reason) { closed.push(reason) }
            }
            component.methods.onInputEnter.call(ctx, { isComposing: true, keyCode: 13 })
            closed.should.deepEqual([])
        })

        it('ignores Enter with IME Process keyCode 229', function () {
            const closed = []
            const ctx = {
                close (reason) { closed.push(reason) }
            }
            component.methods.onInputEnter.call(ctx, { isComposing: false, keyCode: 229 })
            closed.should.deepEqual([])
        })

        it('ignores repeated keydown events from an Enter key that is held down (repeat: true)', function () {
            const closed = []
            const ctx = {
                close (reason) { closed.push(reason) }
            }
            component.methods.onInputEnter.call(ctx, { isComposing: false, keyCode: 13, repeat: true })
            closed.should.deepEqual([])
        })

        it('confirms the notification on normal Enter', function () {
            const closed = []
            const ctx = {
                close (reason) { closed.push(reason) }
            }
            component.methods.onInputEnter.call(ctx, { isComposing: false, keyCode: 13 })
            closed.should.deepEqual(['confirm_clicked'])
        })
    })
})
