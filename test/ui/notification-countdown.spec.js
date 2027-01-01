const fs = require('fs')
const path = require('path')
const vm = require('vm')

const should = require('should') // eslint-disable-line no-unused-vars
const sinon = require('sinon')

const componentPath = path.join(__dirname, '../../ui/src/widgets/ui-notification/UINotification.vue')

function loadNotificationComponent () {
    const src = fs.readFileSync(componentPath, 'utf8')
    const script = src.match(/<script>\n([\s\S]*?)\n<\/script>/)[1]
        .replace("import DOMPurify from 'dompurify'\n", 'const DOMPurify = { sanitize: (value) => value }\n')
        .replace(/import \{ mapState \} from 'vuex'.*\n/, 'const mapState = () => ({})\n')
        .replace('export default ', 'module.exports = ')
    // pass the timer functions through, so that the fake timers apply to the component
    const sandbox = {
        module: { exports: {} },
        exports: {},
        setTimeout: (...args) => setTimeout(...args),
        clearTimeout: (...args) => clearTimeout(...args),
        setInterval: (...args) => setInterval(...args),
        clearInterval: (...args) => clearInterval(...args)
    }
    vm.runInNewContext(script, sandbox, { filename: componentPath })
    return sandbox.module.exports
}

describe('ui-notification countdown', function () {
    const component = loadNotificationComponent()
    let clock

    beforeEach(function () {
        clock = sinon.useFakeTimers()
    })

    afterEach(function () {
        clock.restore()
    })

    function notificationContext () {
        const ctx = {
            ...component.data.call({}),
            displayTime: 3,
            closed: [],
            $store: { commit () {} },
            $nextTick () {},
            $refs: {},
            close (reason) {
                ctx.closed.push(reason)
                ctx.show = false
            }
        }
        ctx.startCountdown = component.methods.startCountdown.bind(ctx)
        return ctx
    }

    it('closes the notification after the display time', function () {
        const ctx = notificationContext()
        component.methods.onMsgInput.call(ctx, { payload: 'first' })
        ctx.show.should.be.true()
        clock.tick(2999)
        ctx.closed.should.eql([])
        clock.tick(1)
        ctx.closed.should.eql(['timeout'])
    })

    it('gives a notification that replaces a shown one the full display time', function () {
        const ctx = notificationContext()
        component.methods.onMsgInput.call(ctx, { payload: 'first' })
        clock.tick(2000)
        component.methods.onMsgInput.call(ctx, { payload: 'second' })
        clock.tick(2000)
        ctx.closed.should.eql([])
        ctx.show.should.be.true()
        clock.tick(1000)
        ctx.closed.should.eql(['timeout'])
    })
})
