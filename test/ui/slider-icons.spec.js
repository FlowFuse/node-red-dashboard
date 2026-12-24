const fs = require('fs')
const path = require('path')

const should = require('should') // eslint-disable-line no-unused-vars
const { createSSRApp } = require('vue')
const { parse } = require('vue/compiler-sfc')
const { renderToString } = require('vue/server-renderer')

const componentPath = path.join(__dirname, '../../ui/src/widgets/ui-slider/UISlider.vue')

describe('ui-slider icons', function () {
    let template
    let vuetify

    before(async function () {
        template = parse(fs.readFileSync(componentPath, 'utf8')).descriptor.template.content
        const module = await import('vuetify/dist/vuetify.js')
        const { createVuetify, components } = module.default || module
        vuetify = createVuetify({ components, ssr: true })
    })

    // Renders the widget's template with Vuetify and lists its parts in the order they appear
    async function renderedParts (options) {
        const app = createSSRApp({
            template,
            data: () => ({
                sliderValue: 0,
                textFieldValue: 0,
                state: { enabled: true },
                className: '',
                label: 'My Slider',
                iconPrepend: null,
                iconAppend: null,
                showTextField: false,
                thumbLabel: false,
                showTicks: false,
                tickScaleX: 0.5,
                tickScaleY: 3,
                min: 0,
                max: 10,
                step: 1,
                direction: 'horizontal',
                isReverse: false,
                color: undefined,
                colorTrack: undefined,
                colorThumb: undefined,
                ...options
            }),
            methods: {
                onSliderChange () {},
                onSliderBlur () {},
                onTextFieldBlur () {},
                onEnter () {}
            }
        })
        app.use(vuetify)
        const html = await renderToString(app)
        return html.match(/My Slider|mdi-[a-z]+|v-slider__container|type="number"/g)
    }

    it('shows the before icon next to the label', async function () {
        const parts = await renderedParts({ iconPrepend: 'mdi-minus' })
        parts.should.deepEqual(['My Slider', 'mdi-minus', 'v-slider__container'])
    })

    it('shows the before icon when the label is empty', async function () {
        const parts = await renderedParts({ label: '', iconPrepend: 'mdi-minus' })
        parts.should.deepEqual(['mdi-minus', 'v-slider__container'])
    })

    it('shows the after icon', async function () {
        const parts = await renderedParts({ iconAppend: 'mdi-plus' })
        parts.should.deepEqual(['My Slider', 'v-slider__container', 'mdi-plus'])
    })

    it('shows both icons together with the text field', async function () {
        const parts = await renderedParts({ iconPrepend: 'mdi-minus', iconAppend: 'mdi-plus', showTextField: true })
        parts.should.deepEqual(['My Slider', 'mdi-minus', 'v-slider__container', 'mdi-plus', 'type="number"'])
    })

    it('shows no icons when none are set', async function () {
        const parts = await renderedParts({ showTextField: true })
        parts.should.deepEqual(['My Slider', 'v-slider__container', 'type="number"'])
    })
})
