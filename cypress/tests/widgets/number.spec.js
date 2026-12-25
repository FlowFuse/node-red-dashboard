/* eslint-disable cypress/no-unnecessary-waiting */
describe('Node/-RED Dashboard 2.0 - Number Input Widget', () => {
    beforeEach(() => {
        cy.deployFixture('dashboard-number-input')
        cy.resetContext()
        cy.visit('/dashboard/page1')
    })

    // Test case: Renders the Number Input widget correctly
    it('renders the Number Input widget correctly', () => {
        cy.get('#nrdb-ui-widget-2f48e919876213cc input[type="text"]').should('exist')
    })

    // Test case: Displays the tooltip correctly
    it('displays the tooltip correctly', () => {
        cy.get('#nrdb-ui-widget-2f48e919876213cc .nrdb-ui-number-field').trigger('mouseover')
        cy.get('.v-tooltip').should('contain', 'Tooltip Text')
    })

    it('emits numeric payload on Enter', () => {
        cy.get('#nrdb-ui-widget-2f48e919876213cc input[type="text"]').clear()
        cy.get('#nrdb-ui-widget-2f48e919876213cc input[type="text"]').type('7{enter}')
        cy.checkOutput('msg.payload', 7)
    })

    it('emits numeric payload on blur', () => {
        cy.get('#nrdb-ui-widget-2f48e919876213cc input[type="text"]').clear()
        cy.get('#nrdb-ui-widget-2f48e919876213cc input[type="text"]').type('4')
        cy.get('#nrdb-ui-widget-2f48e919876213cc input[type="text"]').blur()
        cy.checkOutput('msg.payload', 4)
    })

    it('clamps out-of-range input to max on blur and decrements by step', () => {
        cy.get('#nrdb-ui-widget-2f48e919876213cc input[type="text"]').clear()
        cy.get('#nrdb-ui-widget-2f48e919876213cc input[type="text"]').type('25')
        cy.get('#nrdb-ui-widget-2f48e919876213cc input[type="text"]').blur()
        cy.checkOutput('msg.payload', 10)
        cy.get('#nrdb-ui-widget-2f48e919876213cc input[type="text"]').should('have.value', '10')

        cy.get('#nrdb-ui-widget-2f48e919876213cc [data-testid="decrement"]').click()
        cy.get('#nrdb-ui-widget-2f48e919876213cc input[type="text"]').should('have.value', '9')
    })

    it('emits null when cleared', () => {
        cy.get('#nrdb-ui-widget-2f48e919876213cc input[type="text"]').clear()
        cy.get('#nrdb-ui-widget-2f48e919876213cc input[type="text"]').type('5{enter}')
        cy.checkOutput('msg.payload', 5)

        cy.get('#nrdb-ui-widget-2f48e919876213cc .v-field__clearable i').click()
        cy.checkOutput('msg.payload', null)
    })

    it('applies dynamic label, icon, and clearable updates', () => {
        cy.get('#nrdb-ui-widget-037c9d623a84bc6c button').click()
        cy.get('#nrdb-ui-widget-bc2a346d36830a3f').should('contain', 'Dynamic Label')

        cy.get('#nrdb-ui-widget-2209fb72ae22a9e2 button').click()
        cy.get('#nrdb-ui-widget-bc2a346d36830a3f .mdi-numeric').should('exist')

        cy.get('#nrdb-ui-widget-4907a3daa2e993bd button').click()
        cy.get('#nrdb-ui-widget-bc2a346d36830a3f input[type="text"]').clear()
        cy.get('#nrdb-ui-widget-bc2a346d36830a3f input[type="text"]').type('3{enter}')
        cy.get('#nrdb-ui-widget-bc2a346d36830a3f .v-field__clearable i').should('be.visible').click()
        cy.get('#nrdb-ui-widget-bc2a346d36830a3f input[type="text"]').should('have.value', '')
    })
})
