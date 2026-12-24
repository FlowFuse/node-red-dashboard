describe('Node-RED Dashboard 2.0 - Dropdown Widget', () => {
    beforeEach(() => {
        cy.deployFixture('dashboard-dropdown')
        cy.resetContext()
        cy.setGlobalVar('multi', null)
        cy.visit('/dashboard/page1')
    })

    it('renders single combobox and emits selected value with topic', () => {
        cy.get('#nrdb-ui-widget-dashboard-ui-dropdown-single')
            .should('contain', 'Single Select')
            .find('.v-field')
            .click()

        cy.get('.v-overlay--active .v-list-item').contains('Beta').click()

        cy.checkOutput('msg.payload', 'b')
        cy.checkOutput('msg.topic', 'dd/single')
    })

    it('selects multiple options with chips and emits array payload', () => {
        cy.get('#nrdb-ui-widget-dashboard-ui-dropdown-multi .v-field').click()
        cy.get('.v-overlay--active .v-list-item').contains('Alpha').click()
        cy.get('.v-overlay--active .v-list-item').contains('Gamma').click()

        cy.get('#nrdb-ui-widget-dashboard-ui-dropdown-multi .v-chip')
            .should('have.length', 2)
            .and('contain', 'Alpha')
            .and('contain', 'Gamma')

        cy.checkOutput('multi.0', 'a')
        cy.checkOutput('multi.1', 'c')
    })

    it('updates selection from Node-RED message and persists across reload', () => {
        cy.get('#nrdb-ui-widget-btn-set-beta').click()
        cy.get('#nrdb-ui-widget-dashboard-ui-dropdown-single input').should('have.value', 'Beta')

        cy.reloadDashboard()
        cy.get('#nrdb-ui-widget-dashboard-ui-dropdown-single input').should('have.value', 'Beta')
    })

    it('shows empty state when no options are configured', () => {
        cy.get('#nrdb-ui-widget-dashboard-ui-dropdown-dynamic')
            .should('contain', 'No options available')
    })

    it('updates label and options dynamically via msg.ui_update', () => {
        cy.get('#nrdb-ui-widget-btn-update-dynamic').click()

        cy.get('#nrdb-ui-widget-dashboard-ui-dropdown-dynamic')
            .should('contain', 'Updated Dropdown')
            .and('not.contain', 'No options available')

        cy.get('#nrdb-ui-widget-dashboard-ui-dropdown-dynamic .v-field').click()
        cy.get('.v-overlay--active .v-list-item').contains('Dyn 2').click()
        cy.checkOutput('msg.payload', 'd2')
    })
})
