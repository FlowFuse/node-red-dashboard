describe('Node-RED Dashboard 2.0 - Gauges', () => {
    beforeEach(() => {
        cy.deployFixture('dashboard-gauges')
        cy.visit('/dashboard/page1')
    })

    it('render the correct "type"', () => {
        // Emitting strings
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-tile').find('.nrdb-ui-gauge-tile').should('exist')
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-dial-half').find('.nrdb-ui-gauge-dial').should('exist')
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-dial-34').find('.nrdb-ui-gauge-dial').should('exist')
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-battery').find('.nrdb-ui-gauge-battery').should('exist')
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-tank').find('.nrdb-ui-gauge-tank').should('exist')
    })

    it('updates dial-half and dial-34 displayed values', () => {
        cy.get('#nrdb-ui-widget-btn-gauge-20 button').click()
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-dial-half .nrdb-ui-gauge-value span').should('have.text', '20%')
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-dial-34 .nrdb-ui-gauge-value span').should('have.text', '20%')

        cy.get('#nrdb-ui-widget-btn-gauge-75 button').click()
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-dial-half .nrdb-ui-gauge-value span').should('have.text', '75%')
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-dial-34 .nrdb-ui-gauge-value span').should('have.text', '75%')
    })

    it('updates battery and tank percentages and segment colors', () => {
        cy.get('#nrdb-ui-widget-btn-gauge-20 button').click()
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-battery .nrdb-ui-gauge-battery--fglabel').should('have.text', '20%')
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-battery .nrdb-ui-gauge-battery')
            .should('have.css', 'border-color', 'rgb(35, 209, 35)')
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-tank .nrdb-ui-gauge-tank--fglabel').should('have.text', '20%')
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-tank .nrdb-ui-gauge-tank')
            .should('have.css', 'border-color', 'rgb(85, 219, 236)')

        cy.get('#nrdb-ui-widget-btn-gauge-75 button').click()
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-battery .nrdb-ui-gauge-battery--fglabel').should('have.text', '75%')
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-battery .nrdb-ui-gauge-battery')
            .should('have.css', 'border-color', 'rgb(255, 0, 0)')
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-tank .nrdb-ui-gauge-tank--fglabel').should('have.text', '75%')
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-tank .nrdb-ui-gauge-tank')
            .should('have.css', 'border-color', 'rgb(35, 151, 209)')
    })

    it('clamps battery and tank percentages for values outside min and max', () => {
        cy.get('#nrdb-ui-widget-btn-gauge-neg10 button').click()
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-battery .nrdb-ui-gauge-battery--fglabel').should('have.text', '0%')
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-tank .nrdb-ui-gauge-tank--fglabel').should('have.text', '0%')

        cy.get('#nrdb-ui-widget-btn-gauge-150 button').click()
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-battery .nrdb-ui-gauge-battery--fglabel').should('have.text', '100%')
        cy.get('#nrdb-ui-widget-dashboard-ui-gauge-tank .nrdb-ui-gauge-tank--fglabel').should('have.text', '100%')
    })
})
