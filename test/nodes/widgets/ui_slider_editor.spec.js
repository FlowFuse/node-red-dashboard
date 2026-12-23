const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const sliderHtmlPath = path.join(__dirname, '../../../nodes/widgets/ui_slider.html')

function loadSliderEditor () {
    const html = fs.readFileSync(sliderHtmlPath, 'utf8')
    const scriptMatch = html.match(/<script type="text\/javascript">([\s\S]*?)<\/script>/)
    const templateMatch = html.match(/<script type="text\/html" data-template-name="ui-slider">([\s\S]*?)<\/script>/)
    assert.ok(scriptMatch, 'Expected ui_slider.html javascript block')
    assert.ok(templateMatch, 'Expected ui_slider.html template block')

    let registeredDef = null
    const values = new Map()
    const props = new Map()
    const valCalls = []

    const makeEl = (selector) => ({
        ffElementSizer: () => {},
        typedInput: () => {},
        tooltip: () => {},
        val: (...args) => {
            if (args.length === 0) {
                return values.get(selector)
            }
            valCalls.push([selector, args[0]])
            values.set(selector, args[0])
        },
        prop: (name, value) => {
            props.set(`${selector}:${name}`, value)
        }
    })

    const $ = (selector) => makeEl(selector)
    const RED = {
        _: (key) => key,
        validators: {
            number: () => () => true,
            typedInput: () => () => true
        },
        nodes: {
            node: () => null,
            registerType: (type, def) => {
                if (type === 'ui-slider') {
                    registeredDef = def
                }
            }
        }
    }

    vm.runInNewContext(scriptMatch[1], { RED, $ }, { filename: sliderHtmlPath })
    assert.ok(registeredDef, 'Expected ui-slider definition to be registered')

    return {
        def: registeredDef,
        template: templateMatch[1],
        values,
        props,
        valCalls
    }
}

function simulateHandleEditSave (def, node) {
    const oldValues = {}
    for (const d of Object.keys(def.defaults)) {
        if (typeof node[d] === 'string' || typeof node[d] === 'number') {
            oldValues[d] = node[d]
        } else {
            oldValues[d] = node[d]
        }
    }

    def.oneditsave.call(node)

    let changed = false
    for (const d of Object.keys(def.defaults)) {
        if (oldValues[d] === null || typeof oldValues[d] === 'string' || typeof oldValues[d] === 'number') {
            if (oldValues[d] !== node[d]) {
                changed = true
            }
        } else if (JSON.stringify(oldValues[d]) !== JSON.stringify(node[d])) {
            changed = true
        }
    }
    return changed
}

describe('ui-slider editor', function () {
    it('does not auto-bind thumbLabel to #node-input-thumbLabel', function () {
        const { template } = loadSliderEditor()
        assert.ok(!template.includes('id="node-input-thumbLabel"'))
        assert.ok(template.includes('id="slider-input-thumbLabel"'))
        assert.ok(template.includes('for="slider-input-thumbLabel"'))
    })

    for (const thumbLabel of [true, false, 'always']) {
        it(`keeps workspace clean when opening and saving thumbLabel=${JSON.stringify(thumbLabel)}`, function () {
            const { def, values } = loadSliderEditor()
            const node = { thumbLabel, showTicks: 'always', showTextField: false }

            def.oneditprepare.call(node)
            assert.equal(values.get('#slider-input-thumbLabel'), String(thumbLabel))

            const changed = simulateHandleEditSave(def, node)
            assert.equal(changed, false)
            assert.strictEqual(node.thumbLabel, thumbLabel)
        })
    }

    it('marks workspace dirty when thumbLabel is changed in the editor', function () {
        const { def, values } = loadSliderEditor()
        const node = { thumbLabel: true, showTicks: 'always', showTextField: false }

        def.oneditprepare.call(node)
        values.set('#slider-input-thumbLabel', 'false')

        assert.equal(simulateHandleEditSave(def, node), true)
        assert.strictEqual(node.thumbLabel, false)

        values.set('#slider-input-thumbLabel', 'always')
        assert.equal(simulateHandleEditSave(def, node), true)
        assert.strictEqual(node.thumbLabel, 'always')
    })

    it('does not call .val(false) when showTextField is already false, and defaults undefined to false', function () {
        const editorFalse = loadSliderEditor()
        const nodeFalse = { thumbLabel: true, showTicks: 'always', showTextField: false }
        editorFalse.def.oneditprepare.call(nodeFalse)
        assert.equal(
            editorFalse.valCalls.some(([selector]) => selector === '#node-input-showTextField'),
            false
        )
        assert.strictEqual(nodeFalse.showTextField, false)

        const editorUndef = loadSliderEditor()
        const nodeUndef = { thumbLabel: true, showTicks: 'always' }
        editorUndef.def.oneditprepare.call(nodeUndef)
        assert.strictEqual(nodeUndef.showTextField, false)
        assert.strictEqual(editorUndef.props.get('#node-input-showTextField:checked'), false)
    })
})
