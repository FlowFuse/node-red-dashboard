const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const layoutsDir = path.join(__dirname, '../../ui/src/layouts')

describe('group theme background class', function () {
    for (const file of ['DialogGroup.vue', 'Grid.vue', 'Flex.vue', 'Notebook.vue', 'Tabs.vue']) {
        it(`applies bg-group-background to v-card elements in ${file}`, function () {
            const source = fs.readFileSync(path.join(layoutsDir, file), 'utf8')
            const cards = [...source.matchAll(/<v-card\b[^>]*>/g)].map(m => m[0])
            assert.ok(cards.length > 0, `Expected at least one <v-card> in ${file}`)
            for (const card of cards) {
                assert.match(card, /\bbg-group-background\b/)
            }
        })
    }
})
