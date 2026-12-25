// test admin rights & access in FlowFuse

describe('Node-RED Dashboard 2.0', () => {
    beforeEach(() => {
        cy.deployFixture('dashboard-pages')
        cy.visit('/dashboard')
    })

    it('will redirect to the default page when an unrecognised URL is given', () => {
        cy.url().should('include', '/dashboard/page2')
        cy.get('.v-toolbar-title.v-app-bar-title').should('have.text', 'Page 2')
    })

    it('will have a navigation drawer, accessible via the top-left button, and can switch between pages here', () => {
        // Check we can open the Navigation Drawer
        cy.get('[data-el="nav-drawer"]').should('not.exist')
        cy.get('.v-app-bar-nav-icon').click()
        cy.get('[data-el="nav-drawer"]').should('be.visible')

        // Check we have the pages listed
        cy.get('[data-nav="dashboard-ui-page-1"]').should('be.visible')
        cy.get('[data-nav="dashboard-ui-page-1"]').should('have.text', 'Page 1')
        cy.get('[data-nav="dashboard-ui-page-2"]').should('be.visible')
        cy.get('[data-nav="dashboard-ui-page-2"]').should('have.text', 'Page 2')

        // Click page 1 (default redirect lands on page 2)
        cy.get('[data-nav="dashboard-ui-page-1"]').click({ force: true }) // for some reason Cypress thinks this element is off the screen - it isn't

        // Check we've changed to Page 1
        cy.url().should('include', '/dashboard/page1')
        cy.get('.v-toolbar-title.v-app-bar-title').should('have.text', 'Page 1')
    })
})
