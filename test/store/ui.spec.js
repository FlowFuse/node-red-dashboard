const should = require('should') // eslint-disable-line no-unused-vars

// Unit tests for the getters of the Vuex `ui` store (ui/src/store/ui.mjs).
describe('store: ui getters', function () {
    let ui
    before(async function () {
        // ui/src/store/ui.mjs is an ES module with no imports of its own, so it can be dynamically imported straight
        // into this (CommonJS) mocha spec.
        ui = (await import('../../ui/src/store/ui.mjs')).default
    })

    // `widgetsByGroup` orders the widgets rendered inside a group. See FlowFuse/node-red-dashboard#710: widgets housed
    // in a subflow could only be positioned before or after the whole block of regular widgets, never interleaved
    // between them.
    describe('widgetsByGroup', function () {
        // Each test lists the widgets present (in arbitrary input order) and asserts the ids we expect back in render
        // order. Widgets use the same shape as the `state.widgets` entries built by the ui-base node:
        // { id, type, props, layout }.
        function orderOf (widgets, group = 'g1') {
            const state = { widgets: Object.fromEntries(widgets.map((w) => [w.id, w])) }
            return ui.getters.widgetsByGroup(state)(group).map((w) => w.id)
        }

        it('interleaves a subflow between regular widgets (#710)', function () {
            const widgets = [
                { id: 'a', type: 'ui-text', props: { group: 'g1' }, layout: { order: 1 } },
                { id: 'b', type: 'ui-text', props: { group: 'g1' }, layout: { order: 3 } },
                { id: 's', type: 'ui-template', props: { group: 'g1', templateScope: 'local', subflow: { id: 'sf1', order: 2 } }, layout: { order: 1 } }
            ]
            orderOf(widgets).should.eql(['a', 's', 'b'])
        })

        it('places a subflow at the top of the group', function () {
            const widgets = [
                { id: 'a', type: 'ui-text', props: { group: 'g1' }, layout: { order: 2 } },
                { id: 'b', type: 'ui-text', props: { group: 'g1' }, layout: { order: 3 } },
                { id: 's', type: 'ui-template', props: { group: 'g1', templateScope: 'local', subflow: { id: 'sf1', order: 1 } }, layout: { order: 1 } }
            ]
            orderOf(widgets).should.eql(['s', 'a', 'b'])
        })

        it('places a subflow at the bottom of the group', function () {
            const widgets = [
                { id: 'a', type: 'ui-text', props: { group: 'g1' }, layout: { order: 1 } },
                { id: 'b', type: 'ui-text', props: { group: 'g1' }, layout: { order: 2 } },
                { id: 's', type: 'ui-template', props: { group: 'g1', templateScope: 'local', subflow: { id: 'sf1', order: 99 } }, layout: { order: 1 } }
            ]
            orderOf(widgets).should.eql(['a', 'b', 's'])
        })

        it('sorts a regular-only group purely by layout.order', function () {
            const widgets = [
                { id: 'a', type: 'ui-text', props: { group: 'g1' }, layout: { order: 3 } },
                { id: 'b', type: 'ui-text', props: { group: 'g1' }, layout: { order: 1 } },
                { id: 'c', type: 'ui-text', props: { group: 'g1' }, layout: { order: 2 } }
            ]
            orderOf(widgets).should.eql(['b', 'c', 'a'])
        })

        it('keeps widgets of one subflow instance (mixed types) contiguous and internally ordered by layout.order', function () {
            // Subflow "sf1" contributes two widgets of different types (a ui-text and a ui-template), with s2 before s1
            // by layout.order, and sits as a block at subflow.order 2 - i.e. between regular widgets a and b.
            const widgets = [
                { id: 'a', type: 'ui-text', props: { group: 'g1' }, layout: { order: 1 } },
                { id: 'b', type: 'ui-text', props: { group: 'g1' }, layout: { order: 3 } },
                { id: 's1', type: 'ui-template', props: { group: 'g1', templateScope: 'local', subflow: { id: 'sf1', order: 2 } }, layout: { order: 2 } },
                { id: 's2', type: 'ui-text', props: { group: 'g1', subflow: { id: 'sf1', order: 2 } }, layout: { order: 1 } }
            ]
            orderOf(widgets).should.eql(['a', 's2', 's1', 'b'])
        })

        it('interleaves multiple subflows and regular widgets in the shared order space', function () {
            const widgets = [
                { id: 'a', type: 'ui-text', props: { group: 'g1' }, layout: { order: 1 } },
                { id: 'b', type: 'ui-text', props: { group: 'g1' }, layout: { order: 3 } },
                { id: 'sfA', type: 'ui-template', props: { group: 'g1', templateScope: 'local', subflow: { id: 'sfA', order: 2 } }, layout: { order: 1 } },
                { id: 'sfB', type: 'ui-template', props: { group: 'g1', templateScope: 'local', subflow: { id: 'sfB', order: 4 } }, layout: { order: 1 } }
            ]
            orderOf(widgets).should.eql(['a', 'sfA', 'b', 'sfB'])
        })

        it('excludes non-local scoped ui-templates', function () {
            const widgets = [
                { id: 'a', type: 'ui-text', props: { group: 'g1' }, layout: { order: 1 } },
                { id: 'global', type: 'ui-template', props: { group: 'g1', templateScope: 'global' }, layout: { order: 2 } },
                { id: 'site', type: 'ui-template', props: { group: 'g1', templateScope: 'site:foo' }, layout: { order: 3 } }
            ]
            orderOf(widgets).should.eql(['a'])
        })

        it('only returns widgets belonging to the requested group', function () {
            const widgets = [
                { id: 'a', type: 'ui-text', props: { group: 'g1' }, layout: { order: 1 } },
                { id: 'b', type: 'ui-text', props: { group: 'g2' }, layout: { order: 1 } }
            ]
            orderOf(widgets, 'g1').should.eql(['a'])
        })

        it('sorts a widget with order 0 first, like the editor layout manager', function () {
            const widgets = [
                { id: 'a', type: 'ui-text', props: { group: 'g1' }, layout: { order: 2 } },
                { id: 'b', type: 'ui-text', props: { group: 'g1' }, layout: { order: 0 } },
                { id: 'c', type: 'ui-text', props: { group: 'g1' }, layout: { order: 1 } }
            ]
            orderOf(widgets).should.eql(['b', 'c', 'a'])
        })

        it('sorts a string "0" order the same as a numeric 0 (#2367)', function () {
            const widgets = [
                { id: 'a', type: 'ui-text', props: { group: 'g1' }, layout: { order: '2' } },
                { id: 'b', type: 'ui-text', props: { group: 'g1' }, layout: { order: 0 } },
                { id: 'c', type: 'ui-text', props: { group: 'g1' }, layout: { order: '1' } },
                { id: 'd', type: 'ui-text', props: { group: 'g1' }, layout: { order: '0' } }
            ]
            orderOf(widgets).should.eql(['b', 'd', 'c', 'a'])
        })

        it('sorts subflow widgets with a mix of numeric and string orders (#2367)', function () {
            const widgets = [
                { id: 'zero', type: 'ui-text', props: { group: 'g1', subflow: { id: 'sf1', order: 1 } }, layout: { order: 0 } },
                { id: 'two', type: 'ui-text', props: { group: 'g1', subflow: { id: 'sf1', order: 1 } }, layout: { order: '2' } },
                { id: 'one', type: 'ui-text', props: { group: 'g1', subflow: { id: 'sf1', order: 1 } }, layout: { order: '1' } },
                { id: 'three', type: 'ui-text', props: { group: 'g1', subflow: { id: 'sf1', order: 1 } }, layout: { order: '3' } }
            ]
            orderOf(widgets).should.eql(['zero', 'one', 'two', 'three'])
        })

        it('sorts a subflow with order 0 first', function () {
            const widgets = [
                { id: 'a', type: 'ui-text', props: { group: 'g1' }, layout: { order: 1 } },
                { id: 'b', type: 'ui-text', props: { group: 'g1' }, layout: { order: 2 } },
                { id: 's', type: 'ui-template', props: { group: 'g1', templateScope: 'local', subflow: { id: 'sf1', order: 0 } }, layout: { order: 1 } }
            ]
            orderOf(widgets).should.eql(['s', 'a', 'b'])
        })

        it('sinks a widget with no order to the end', function () {
            const widgets = [
                { id: 'a', type: 'ui-text', props: { group: 'g1' }, layout: {} },
                { id: 'b', type: 'ui-text', props: { group: 'g1' }, layout: { order: 0 } }
            ]
            orderOf(widgets).should.eql(['b', 'a'])
        })
    })

    describe('tabsByPage', function () {
        function tabsOf (groups, tabs, hiddenTabs, untabbedGroups) {
            const state = {
                pages: { p1: { id: 'p1', layout: 'tabs', tabs, hiddenTabs, untabbedGroups } },
                groups: Object.fromEntries(groups.map((g) => [g.id, { page: 'p1', visible: true, ...g }]))
            }
            const getters = { groupsByPage: ui.getters.groupsByPage(state) }
            return ui.getters.tabsByPage(state, getters)('p1').map((t) => ({ id: t.id, name: t.name, groups: t.groups.map((g) => g.id) }))
        }

        it('renders one tab per group when the page defines no tabs', function () {
            tabsOf([
                { id: 'g2', name: 'B', order: 2 },
                { id: 'g1', name: 'A', order: 1 }
            ]).should.eql([
                { id: 'g1', name: 'A', groups: ['g1'] },
                { id: 'g2', name: 'B', groups: ['g2'] }
            ])
        })

        it('keeps groups with order 0 first, as the Tabs layout always has', function () {
            tabsOf([
                { id: 'g1', name: 'B', order: 1 },
                { id: 'g0', name: 'A', order: 0 },
                { id: 'g2', name: 'C', order: 2 }
            ]).map((t) => t.id).should.eql(['g0', 'g1', 'g2'])
        })

        it('renders groups sharing a tab id in one tab, ordered by group order', function () {
            tabsOf([
                { id: 'g2', name: 'Attachments', order: 2, tab: 't1' },
                { id: 'g1', name: 'Compose', order: 1, tab: 't1' }
            ], [{ id: 't1', name: 'Compose' }]).should.eql([
                { id: 't1', name: 'Compose', groups: ['g1', 'g2'] }
            ])
        })

        it('orders tabs by the page tab list, not by group order', function () {
            tabsOf([
                { id: 'g1', name: 'A', order: 1, tab: 't2' },
                { id: 'g2', name: 'B', order: 2, tab: 't1' }
            ], [{ id: 't1', name: 'First' }, { id: 't2', name: 'Second' }]).map((t) => t.id).should.eql(['t1', 't2'])
        })

        it('omits tabs with no visible groups', function () {
            tabsOf([
                { id: 'g1', name: 'A', order: 1, tab: 't1', visible: false },
                { id: 'g2', name: 'B', order: 2, tab: 't2' }
            ], [{ id: 't1', name: 'Hidden' }, { id: 't2', name: 'Shown' }]).map((t) => t.id).should.eql(['t2'])
        })

        it('excludes dialog groups', function () {
            tabsOf([
                { id: 'g1', name: 'A', order: 1, tab: 't1' },
                { id: 'g2', name: 'Dialog', order: 2, tab: 't1', groupType: 'dialog' }
            ], [{ id: 't1', name: 'Tab' }]).should.eql([
                { id: 't1', name: 'Tab', groups: ['g1'] }
            ])
        })

        it('gives a group pointing at an unknown tab its own tab', function () {
            tabsOf([
                { id: 'g1', name: 'Orphan', order: 1, tab: 'deleted' }
            ], [{ id: 't1', name: 'Tab' }]).should.eql([
                { id: 'g1', name: 'Orphan', groups: ['g1'] }
            ])
        })

        it('omits tabs hidden with ui-control, along with their groups', function () {
            tabsOf([
                { id: 'g1', name: 'A', order: 1, tab: 't1' },
                { id: 'g2', name: 'B', order: 2, tab: 't2' },
                { id: 'g3', name: 'Loose', order: 3 }
            ], [{ id: 't1', name: 'First' }, { id: 't2', name: 'Second' }], ['t1']).should.eql([
                { id: 't2', name: 'Second', groups: ['g2'] },
                { id: 'g3', name: 'Loose', groups: ['g3'] }
            ])
        })

        it('places untabbed groups after the page tabs', function () {
            tabsOf([
                { id: 'g1', name: 'Loose', order: 1 },
                { id: 'g2', name: 'B', order: 2, tab: 't1' }
            ], [{ id: 't1', name: 'Tab' }]).map((t) => t.id).should.eql(['t1', 'g1'])
        })

        it('leaves out untabbed groups when the page renders them above the tabs', function () {
            tabsOf([
                { id: 'g1', name: 'Loose', order: 1 },
                { id: 'g2', name: 'B', order: 2, tab: 't1' }
            ], [{ id: 't1', name: 'Tab' }], undefined, 'above').should.eql([
                { id: 't1', name: 'Tab', groups: ['g2'] }
            ])
        })
    })

    describe('untabbedGroupsByPage', function () {
        function untabbedOf (groups, tabs, untabbedGroups) {
            const state = {
                pages: { p1: { id: 'p1', layout: 'tabs', tabs, untabbedGroups } },
                groups: Object.fromEntries(groups.map((g) => [g.id, { page: 'p1', visible: true, ...g }]))
            }
            const getters = { groupsByPage: ui.getters.groupsByPage(state) }
            return ui.getters.untabbedGroupsByPage(state, getters)('p1').map((g) => g.id)
        }

        it('returns the visible groups without a tab, in group order, when the page renders them above the tabs', function () {
            untabbedOf([
                { id: 'g3', name: 'Second', order: 3 },
                { id: 'g1', name: 'Tabbed', order: 1, tab: 't1' },
                { id: 'g2', name: 'First', order: 2 },
                { id: 'g4', name: 'Hidden', order: 4, visible: false },
                { id: 'g5', name: 'Dialog', order: 5, groupType: 'dialog' },
                { id: 'g6', name: 'Orphan', order: 6, tab: 'deleted' }
            ], [{ id: 't1', name: 'Tab' }], 'above').should.eql(['g2', 'g3', 'g6'])
        })

        it('returns every visible group when the page defines no tabs', function () {
            untabbedOf([
                { id: 'g2', name: 'B', order: 2 },
                { id: 'g1', name: 'A', order: 1 }
            ], undefined, 'above').should.eql(['g1', 'g2'])
        })

        it('returns no groups when the page renders them as tabs, the default', function () {
            const groups = [{ id: 'g1', name: 'Loose', order: 1 }]
            untabbedOf(groups, [], undefined).should.eql([])
            untabbedOf(groups, [], 'tabs').should.eql([])
        })
    })
})

describe('ui store - dashboard getter', function () {
    it('returns undefined before any ui-config has arrived', function () {
        const uiStore = require('../../ui/src/store/ui.mjs')
        const getters = uiStore.default ? uiStore.default.getters : uiStore.getters
        should(getters.dashboard({ dashboards: null })).be.undefined()
        should(getters.dashboard({ dashboards: {} })).be.undefined()
        getters.dashboard({ dashboards: { abc: { id: 'abc' } } }).should.deepEqual({ id: 'abc' })
    })
})
