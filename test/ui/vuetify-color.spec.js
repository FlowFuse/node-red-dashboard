const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const widgetsPath = path.join(__dirname, '../../ui/src/widgets')
const packages = {
    dompurify: { sanitize: (value) => value },
    vuex: { mapState: () => ({}) }
}

// Runs the <script> of a widget, with its own relative imports and stubs for the packages
function loadWidget (file) {
    const filePath = path.join(widgetsPath, file)
    const script = fs.readFileSync(filePath, 'utf8').match(/<script>\n([\s\S]*?)\n<\/script>/)[1]
        .replace(/^import (.+) from '(.+?)'.*$/gm, "const $1 = load('$2')")
        .replace('export default ', 'module.exports = ')
    const load = (source) => source.startsWith('.') ? require(path.resolve(path.dirname(filePath), source)) : packages[source]
    const sandbox = { module: { exports: {} }, load }
    vm.runInNewContext(script, sandbox, { filename: filePath })
    return sandbox.module.exports
}

// A widget instance whose properties hold the given values
function instance (properties, extra = {}) {
    return { id: 'widget', props: {}, messages: {}, getProperty: (name) => properties[name], ...extra }
}

const cases = [
    ['ui-button buttonColor', 'ui-button/UIButton.vue', 'buttonColor', (color) => instance({ buttonColor: color })],
    ['ui-button iconColor', 'ui-button/UIButton.vue', 'iconColor', (color) => instance({ iconColor: color })],
    ['ui-switch oncolor', 'ui-switch/UISwitch.vue', 'color', (color) => instance({ oncolor: color, offcolor: '#000000' }, { status: true })],
    ['ui-switch offcolor', 'ui-switch/UISwitch.vue', 'color', (color) => instance({ oncolor: '#000000', offcolor: color }, { status: false })],
    ['ui-slider color', 'ui-slider/UISlider.vue', 'color', (color) => instance({ color })],
    ['ui-slider colorTrack', 'ui-slider/UISlider.vue', 'colorTrack', (color) => instance({ colorTrack: color })],
    ['ui-slider colorThumb', 'ui-slider/UISlider.vue', 'colorThumb', (color) => instance({ colorThumb: color })],
    ['ui-progress color', 'ui-progress/UIProgress.vue', 'color', (color) => instance({ color })],
    ['ui-notification progressColor', 'ui-notification/UINotification.vue', 'progressColor', (color) => instance({ progressColor: color })],
    ['ui-notification msg.color', 'ui-notification/UINotification.vue', 'progressColor', (color) => instance({}, { messages: { widget: { color } } })],
    ['ui-notification color', 'ui-notification/UINotification.vue', 'progressColor', (color) => instance({}, { color })],
    ['ui-button-group option color', 'ui-button-group/UIButtonGroup.vue', 'selectedColor', (color) => instance({}, {
        props: { useThemeColors: false },
        selection: 'a',
        findOptionByValue: () => ({ value: 'a', color })
    })]
]

describe('Colors passed to Vuetify', function () {
    cases.forEach(([name, file, computed, create]) => {
        describe(name, function () {
            const resolve = (color) => loadWidget(file).computed[computed].call(create(color))

            it('turns CSS color names into a color Vuetify can use, in any case', function () {
                assert.equal(resolve('IndianRed'), 'rgb(205, 92, 92)')
                assert.equal(resolve('dodgerblue'), 'rgb(30, 144, 255)')
            })

            it('uses the CSS color when a palette name is not in lowercase', function () {
                assert.equal(resolve('Red'), 'rgb(255, 0, 0)')
                assert.equal(resolve('Transparent'), 'rgba(0, 0, 0, 0)')
            })

            it('keeps theme colors, palette names and CSS values', function () {
                const colors = ['primary', 'error', 'red', 'grey', 'transparent', 'blue-lighten-2', '#CD5C5C', 'rgb(205, 92, 92)', 'var(--my-color)']
                colors.forEach((color) => assert.equal(resolve(color), color))
            })
        })
    })

    it('keeps an unset color', function () {
        const { buttonColor } = loadWidget('ui-button/UIButton.vue').computed
        assert.equal(buttonColor.call(instance({ buttonColor: '' })), '')
        assert.equal(buttonColor.call(instance({})), undefined)
    })
})
