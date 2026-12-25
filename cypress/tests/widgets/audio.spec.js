describe('Node-RED Dashboard 2.0 - Audio Widget', () => {
    beforeEach(() => {
        cy.deployFixture('dashboard-audio')
        cy.resetContext()
        cy.visit('/dashboard/page1')
    })

    it('renders audio controls with initial src and boolean flags off', () => {
        cy.get('#nrdb-ui-widget-dashboard-ui-audio audio').should(($el) => {
            expect($el).to.have.attr('controls')
            expect($el).to.have.attr('src', '/dashboard/initial.mp3')
            expect($el).to.not.have.attr('loop')
            expect($el).to.have.prop('muted', false)
            expect($el).to.not.have.attr('autoplay')
        })
    })

    it('updates src from payload and persists across reload', () => {
        cy.get('#nrdb-ui-widget-btn-audio-src').click()
        cy.get('#nrdb-ui-widget-dashboard-ui-audio audio')
            .should('have.attr', 'src', '/dashboard/updated.mp3')

        cy.reloadDashboard()
        cy.get('#nrdb-ui-widget-dashboard-ui-audio audio')
            .should('have.attr', 'src', '/dashboard/updated.mp3')
    })

    it('applies dynamic loop, muted, and autoplay props and persists across reload', () => {
        cy.get('#nrdb-ui-widget-btn-audio-props').click()
        cy.get('#nrdb-ui-widget-dashboard-ui-audio audio').should(($el) => {
            expect($el).to.have.attr('loop')
            expect($el).to.have.prop('muted', true)
            expect($el).to.have.attr('autoplay')
        })

        cy.reloadDashboard()
        cy.get('#nrdb-ui-widget-dashboard-ui-audio audio').should(($el) => {
            expect($el).to.have.attr('loop')
            expect($el).to.have.prop('muted', true)
            expect($el).to.have.attr('autoplay')
        })
    })

    it('emits widget-action for play, pause, and ended audio events', () => {
        for (const evt of ['play', 'pause', 'ended']) {
            cy.get('#nrdb-ui-widget-dashboard-ui-audio audio').trigger(evt)
            cy.checkOutput('msg._event', evt)
        }
    })

    it('clears audio src when receiving playback stop', () => {
        cy.get('#nrdb-ui-widget-btn-audio-stop').click()
        cy.get('#nrdb-ui-widget-dashboard-ui-audio audio')
            .should('have.attr', 'src', '')
    })
})
