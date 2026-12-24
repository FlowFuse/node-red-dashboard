const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const srcDir = path.join(__dirname, '../../ui/src')

// the .vue component and the store can't be required here, so evaluate their source without the imports
function evaluate (file, pattern) {
    const source = fs.readFileSync(path.join(srcDir, file), 'utf8')
    const script = source.match(pattern)[1]
        .replace(/^import .*$/gm, '')
        .replace('export default', 'return')
    // eslint-disable-next-line no-new-func
    return new Function('mapState', script)(() => ({}))
}

describe('ui-slider send', function () {
    const component = evaluate('widgets/ui-slider/UISlider.vue', /<script>([\s\S]*?)<\/script>/)
    const { mutations } = evaluate('store/data.mjs', /([\s\S]*)/)

    function moveSlider (messages, value) {
        const state = { messages }
        const emitted = []
        component.methods.send.call({
            id: 'slider-1',
            sliderValue: value,
            messages: state.messages,
            $store: { commit: (type, data) => mutations[type.split('/')[1]](state, data) },
            $socket: { emit: (...args) => emitted.push(args) }
        })
        return { state, emitted }
    }

    it('stores the value when no message has arrived yet', function () {
        const { state, emitted } = moveSlider({}, 40)
        assert.deepEqual(state.messages['slider-1'], { payload: 40 })
        assert.deepEqual(emitted, [['widget-change', 'slider-1', 40]])
    })

    it('keeps the other message properties when updating the value', function () {
        const { state } = moveSlider({ 'slider-1': { topic: 'volume', payload: 10 } }, 40)
        assert.deepEqual(state.messages['slider-1'], { topic: 'volume', payload: 40 })
    })
})
