describe('Node-RED Dashboard 2.0 - Link Config Node', () => {
    beforeEach(() => {
        cy.deployFixture('dashboard-links')
        cy.visit('/dashboard/page1')
        cy.get('[data-el="nav-drawer"]').should('be.visible')
    })

    it('renders _blank link with target and rel=noopener', () => {
        cy.get('[data-nav="dashboard-ui-link-blank"]')
            .should('be.visible')
            .and('contain', 'External Docs')
            .and('have.attr', 'href', 'https://dashboard.flowfuse.com')
            .and('have.attr', 'target', '_blank')
            .and('have.attr', 'rel', 'noopener')
    })

    it('renders _self link without target or rel', () => {
        cy.get('[data-nav="dashboard-ui-link-self"]')
            .should('be.visible')
            .and('contain', 'Same Tab Link')
            .should(($el) => {
                expect($el).to.have.attr('href', 'https://example.com')
                expect($el).to.not.have.attr('target')
                expect($el).to.not.have.attr('rel')
            })
    })

    it('hides invisible links from the navigation drawer', () => {
        cy.get('[data-nav="dashboard-ui-link-hidden"]').should('not.exist')
    })

    it('marks disabled links as disabled', () => {
        cy.get('[data-nav="dashboard-ui-link-disabled"]')
            .should('be.visible')
            .and('have.class', 'v-list-item--disabled')
    })
})
