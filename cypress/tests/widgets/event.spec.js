describe('Node-RED Dashboard 2.0 - Event Widget', () => {
    beforeEach(() => {
        cy.deployFixture('dashboard-event')
        cy.setGlobalVar('events', [])
        cy.visit('/dashboard/page1?src=test')
    })

    it('emits $pageview on load and $pageleave/$pageview when navigating pages', () => {
        cy.checkOutput('events.0.topic', '$pageview')
        cy.checkOutput('events.0.pageName', 'Page 1')
        cy.checkOutput('events.0.query.src', 'test')

        cy.get('#nrdb-ui-widget-btn-go-page2').click()
        cy.url().should('include', '/dashboard/page2?foo=bar')

        cy.checkOutput('events.1.topic', '$pageleave')
        cy.checkOutput('events.1.pageName', 'Page 1')
        cy.checkOutput('events.2.topic', '$pageview')
        cy.checkOutput('events.2.pageName', 'Page 2')
        cy.checkOutput('events.2.query.foo', 'bar')
    })
})
