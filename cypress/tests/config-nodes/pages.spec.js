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

        // Click page 2
        cy.get('[data-nav="dashboard-ui-page-2"]').click({ force: true }) // for some reason Cypress thinks this element is off the screen - it isn't

        // Check we've changed to Page 2
        cy.url().should('include', '/dashboard/page2')
    })
})

describe('Node-RED Dashboard 2.0 - Sidebar', () => {
    function deployNavigationStyle (navigationStyle) {
        cy.deployFixture('dashboard-pages', [
            { mode: 'merge', id: 'dashboard-ui-base', data: { navigationStyle } }
        ])
        cy.visit('/dashboard/page2')
        cy.get('.v-toolbar-title.v-app-bar-title').should('have.text', 'Page 2')
    }

    function swipe (fromX, toX) {
        // eslint-disable-next-line promise/catch-or-return, promise/always-return
        cy.window().then((win) => {
            const target = win.document.querySelector('.v-main')
            const dispatch = (type, clientX) => {
                const touch = new win.Touch({ identifier: 1, target, clientX, clientY: 300 })
                target.dispatchEvent(new win.TouchEvent(type, {
                    bubbles: true,
                    cancelable: true,
                    touches: type === 'touchend' ? [] : [touch],
                    changedTouches: [touch]
                }))
            }
            dispatch('touchstart', fromX)
            dispatch('touchmove', (fromX + toX) / 2)
            dispatch('touchmove', toX)
            dispatch('touchend', toX)
        })
        // give the sidebar time to open or close
        // eslint-disable-next-line cypress/no-unnecessary-waiting
        cy.wait(500)
    }

    it('can be opened with a swipe when set to "Collapsing"', () => {
        cy.viewport('iphone-8')
        deployNavigationStyle('default')
        cy.get('.v-navigation-drawer--active').should('not.exist')
        swipe(5, 250)
        cy.get('.v-navigation-drawer--active').should('exist')
    })

    it('cannot be opened with a swipe when set to "Always Hide"', () => {
        cy.viewport('iphone-8')
        deployNavigationStyle('none')
        swipe(5, 250)
        cy.get('.v-navigation-drawer--active').should('not.exist')
    })

    it('cannot be closed with a swipe when set to "Fixed"', () => {
        cy.viewport('ipad-2')
        deployNavigationStyle('fixed')
        cy.get('.v-navigation-drawer--active').should('exist')
        swipe(250, 5)
        cy.get('.v-navigation-drawer--active').should('exist')
    })

    it('cannot be closed with a swipe when set to "Collapse to Icons"', () => {
        cy.viewport('ipad-2')
        deployNavigationStyle('icon')
        cy.get('.v-navigation-drawer--active').should('exist')
        swipe(60, 5)
        cy.get('.v-navigation-drawer--active').should('exist')
    })

    it('is removed from an open dashboard when "Always Hide" is deployed', () => {
        deployNavigationStyle('fixed')
        cy.get('.v-navigation-drawer--active').should('exist')
        // eslint-disable-next-line promise/catch-or-return
        cy.request({ url: '/flows', headers: { 'Node-RED-API-Version': 'v2' } }).then((res) => {
            res.body.flows.find((node) => node.id === 'dashboard-ui-base').navigationStyle = 'none'
            return cy.deployFlow(res.body.rev, res.body.flows)
        })
        cy.get('.v-navigation-drawer--active').should('not.exist')
    })
})
