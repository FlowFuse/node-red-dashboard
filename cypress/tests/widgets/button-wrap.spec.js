describe('Node-RED Dashboard 2.0 - Button label wrapping (#151, #551)', () => {
    beforeEach(() => {
        cy.deployFixture('dashboard-button-wrap')
        cy.visit('/dashboard/page1')
    })

    it('wraps a long label instead of clipping it at each end', () => {
        const content = '#nrdb-ui-widget-dashboard-btn-long .v-btn__content'
        cy.get(content).should('have.css', 'white-space', 'normal')
        // eslint-disable-next-line promise/always-return, promise/catch-or-return
        cy.get(`${content} span`).then(($span) => {
            const range = $span[0].ownerDocument.createRange()
            range.selectNodeContents($span[0])
            expect(range.getClientRects().length, 'label lays out on multiple lines (wrapped, not clipped on one)').to.be.greaterThan(1)
        })
    })

    it('never breaks a short label mid-token (#2201)', () => {
        const content = '#nrdb-ui-widget-dashboard-btn-numeric .v-btn__content'
        cy.get(content).should('have.css', 'overflow-wrap', 'normal')
        // eslint-disable-next-line promise/always-return, promise/catch-or-return
        cy.get(`${content} span`).then(($span) => {
            const range = $span[0].ownerDocument.createRange()
            range.selectNodeContents($span[0])
            expect(range.getClientRects().length, 'numeric label stays on a single line').to.equal(1)
        })
    })

    it('reduces button padding on narrow cells to fit short labels (#2220)', () => {
        cy.get('#nrdb-ui-widget-dashboard-btn-numeric').should('have.css', 'container-type', 'inline-size')
        // eslint-disable-next-line promise/always-return, promise/catch-or-return
        cy.get('#nrdb-ui-widget-dashboard-btn-numeric').then(($w) => {
            const btn = $w[0].querySelector('.v-btn')
            const pad = parseFloat(getComputedStyle(btn).paddingLeft)
            if ($w[0].getBoundingClientRect().width <= 80) {
                expect(pad, 'narrow cell uses reduced padding').to.be.lessThan(16)
            }
            return null
        })
    })

    it('gives the label more space when the button gets wider (#2276)', () => {
        const widget = '#nrdb-ui-widget-dashboard-btn-long'
        const content = `${widget} .v-btn__content`
        cy.get(widget).invoke('css', 'width', '80px')
        return cy.get(content).invoke('width').then((narrowWidth) => {
            cy.get(widget).invoke('css', 'width', '90px')
            return cy.get(content).should(($content) => {
                expect($content.width(), 'wider button has more room for its label').to.be.greaterThan(narrowWidth)
            })
        })
    })

    it('clamps the label so the button never overflows its cell', () => {
        const widget = '#nrdb-ui-widget-dashboard-btn-long'
        // eslint-disable-next-line promise/always-return, promise/catch-or-return
        cy.get(widget).then(($w) => {
            const cell = $w[0].getBoundingClientRect()
            const btn = $w[0].querySelector('.v-btn').getBoundingClientRect()
            expect(btn.bottom, 'button stays within its cell (no overflow past the card)').to.be.at.most(cell.bottom + 1)
        })
    })

    it('stays within its cell on the compact (32px row) theme too', () => {
        cy.visit('/dashboard/page2')
        cy.get('.nrdb-app').should('have.class', 'nrdb-view-density--compact')
        const widget = '#nrdb-ui-widget-dashboard-btn-long-compact'
        // eslint-disable-next-line promise/always-return, promise/catch-or-return
        cy.get(widget).then(($w) => {
            const cell = $w[0].getBoundingClientRect()
            const btn = $w[0].querySelector('.v-btn').getBoundingClientRect()
            expect(btn.bottom, 'compact button stays within its cell').to.be.at.most(cell.bottom + 1)
        })
    })
})
