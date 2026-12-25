describe('Node-RED Dashboard 2.0 - Progress Widget', () => {
    beforeEach(() => {
        cy.deployFixture('dashboard-progress')
        cy.visit('/dashboard/page1')
    })

    it('renders initially at 0%', () => {
        cy.get('#nrdb-ui-widget-dashboard-ui-progress')
            .should('contain', 'Upload Progress: 0%')
            .find('.v-progress-linear')
            .should('have.attr', 'aria-valuenow', '0')
    })

    it('updates progress value and persists across reload', () => {
        cy.get('#nrdb-ui-widget-btn-progress-45').click()
        cy.get('#nrdb-ui-widget-dashboard-ui-progress')
            .should('contain', 'Upload Progress: 45%')
            .find('.v-progress-linear')
            .should('have.attr', 'aria-valuenow', '45')

        cy.reloadDashboard()
        cy.get('#nrdb-ui-widget-dashboard-ui-progress')
            .should('contain', 'Upload Progress: 45%')
            .find('.v-progress-linear')
            .should('have.attr', 'aria-valuenow', '45')
    })

    it('applies dynamic label and color via msg.ui_update and persists across reload', () => {
        cy.get('#nrdb-ui-widget-btn-progress-dynamic').click()
        cy.get('#nrdb-ui-widget-dashboard-ui-progress')
            .should('contain', 'Almost Done: 80%')
            .find('.v-progress-linear')
            .should('have.attr', 'aria-valuenow', '80')
        cy.get('#nrdb-ui-widget-dashboard-ui-progress .nrdb-ui-progress-wrapper')
            .should('have.css', 'border-color', 'rgb(255, 0, 0)')

        cy.reloadDashboard()
        cy.get('#nrdb-ui-widget-dashboard-ui-progress')
            .should('contain', 'Almost Done: 80%')
            .find('.v-progress-linear')
            .should('have.attr', 'aria-valuenow', '80')
        cy.get('#nrdb-ui-widget-dashboard-ui-progress .nrdb-ui-progress-wrapper')
            .should('have.css', 'border-color', 'rgb(255, 0, 0)')
    })
})
