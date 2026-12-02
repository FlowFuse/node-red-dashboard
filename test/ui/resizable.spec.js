const should = require('should') // eslint-disable-line no-unused-vars

describe('wysiwyg resizable mixin', function () {
    let resizable
    let originalDocument
    let originalImage

    before(async function () {
        originalDocument = global.document
        originalImage = global.Image
        global.Image = class {}
        resizable = (await import('../../ui/src/layouts/wysiwyg/resizable.js')).default
    })

    beforeEach(function () {
        global.document = new EventTarget()
    })

    after(function () {
        global.document = originalDocument
        global.Image = originalImage
    })

    function makeVm (group) {
        const vm = {
            ...resizable.data(),
            group,
            index: 0,
            emitted: [],
            $emit (name, payload) {
                this.emitted.push([name, payload])
            }
        }
        for (const [name, fn] of Object.entries(resizable.methods)) {
            vm[name] = fn.bind(vm)
        }
        return vm
    }

    function dragEvent (type, x, y, target) {
        const event = new Event(type, { cancelable: true })
        event.x = x
        event.y = y
        Object.defineProperty(event, 'target', { value: target })
        event.dataTransfer = { setDragImage () {} }
        return event
    }

    function dragOver (x, y) {
        document.dispatchEvent(dragEvent('dragover', x, y))
    }

    function startWidgetResize (mode) {
        const item = { id: 'w1', props: { width: 3, height: 1 }, layout: { width: 3, height: 1 } }
        const el = { clientWidth: 300, clientHeight: 48 }
        const handle = { closest: () => el }
        const vm = makeVm({ width: 6 })
        vm.onHandleDragStart(dragEvent('dragstart', 100, 100, handle), 0, 'widget', item, mode)
        return { vm, item }
    }

    it('resizes a widget width from document dragover coordinates', function () {
        const { item } = startWidgetResize('ew')
        dragOver(400, 100)
        item.props.width.should.equal(6)
        item.layout.width.should.equal(6)
    })

    it('resizes a widget height from document dragover coordinates', function () {
        const { item } = startWidgetResize('ns')
        dragOver(100, 196)
        item.props.height.should.equal(3)
        item.layout.height.should.equal(3)
    })

    it('resizes a group width from document dragover coordinates', function () {
        const vm = makeVm({ width: 6 })
        vm.$refs = { 'group-resize-view': { clientWidth: 600 } }
        vm.$el = { parentElement: { closest: () => ({ clientWidth: 600 }) } }
        vm.onHandleDragStart(dragEvent('dragstart', 100, 100), 0, 'group', vm.group, 'top')
        dragOver(400, 100)
        vm.emitted.should.eql([['resize', { index: 0, width: 9 }]])
    })

    it('stops tracking dragover once the resize ends', function () {
        const { vm, item } = startWidgetResize('ew')
        vm.onHandleDragEnd(dragEvent('dragend', 100, 100))
        dragOver(400, 100)
        item.props.width.should.equal(3)
    })

    it('stops tracking dragover if unmounted mid-resize', function () {
        const { vm, item } = startWidgetResize('ew')
        resizable.beforeUnmount.call(vm)
        dragOver(400, 100)
        item.props.width.should.equal(3)
    })
})
