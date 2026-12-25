describe('Node-RED Dashboard 2.0 - File Input Widget', () => {
    beforeEach(() => {
        cy.deployFixture('dashboard-file-input')
        cy.resetContext()
        cy.setGlobalVar('uploadedFiles', [])
        cy.visit('/dashboard/page1')
    })

    it('renders the file input with label, icon, and disabled upload button', () => {
        cy.get('#nrdb-ui-widget-dashboard-ui-file-input-single')
            .should('contain', 'Upload File')
            .find('.mdi-paperclip')
            .should('exist')
        cy.get('#nrdb-ui-widget-dashboard-ui-file-input-single button')
            .should('contain', 'Upload')
            .and('be.disabled')
    })

    it('uploads a single file, emits payload metadata and topic, and resets', () => {
        cy.get('#nrdb-ui-widget-dashboard-ui-file-input-single input[type="file"]')
            .selectFile({
                contents: Cypress.Buffer.from('hello world'),
                fileName: 'hello.txt',
                mimeType: 'text/plain'
            }, { force: true })

        cy.get('#nrdb-ui-widget-dashboard-ui-file-input-single button')
            .should('not.be.disabled')
            .click()

        cy.checkOutput('msg.file.name', 'hello.txt')
        cy.checkOutput('msg.file.size', 11)
        cy.checkOutput('msg.payloadSize', 11)
        cy.checkOutput('msg.topic', 'file/uploaded')

        cy.get('#nrdb-ui-widget-dashboard-ui-file-input-single')
            .should('contain', 'File Uploaded!')
            .contains('Upload Another File')
            .click()

        cy.get('#nrdb-ui-widget-dashboard-ui-file-input-single input[type="file"]').should('exist')
        cy.get('#nrdb-ui-widget-dashboard-ui-file-input-single button').should('be.disabled')
    })

    it('rejects oversized files and keeps upload disabled', () => {
        cy.get('#nrdb-ui-widget-dashboard-ui-file-input-single input[type="file"]')
            .selectFile({
                contents: Cypress.Buffer.alloc(1000001),
                fileName: 'big.bin',
                mimeType: 'application/octet-stream'
            }, { force: true })

        cy.get('#nrdb-ui-widget-dashboard-ui-file-input-single')
            .should('contain', 'File size should be at most 1 MB!')
        cy.get('#nrdb-ui-widget-dashboard-ui-file-input-single button')
            .should('be.disabled')
    })

    it('uploads multiple files when allowMultiple is enabled', () => {
        cy.get('#nrdb-ui-widget-dashboard-ui-file-input-multi input[type="file"]')
            .selectFile([
                {
                    contents: Cypress.Buffer.from('one'),
                    fileName: 'one.txt',
                    mimeType: 'text/plain'
                },
                {
                    contents: Cypress.Buffer.from('two'),
                    fileName: 'two.txt',
                    mimeType: 'text/plain'
                }
            ], { force: true })

        cy.get('#nrdb-ui-widget-dashboard-ui-file-input-multi button')
            .should('not.be.disabled')
            .click()

        cy.get('#nrdb-ui-widget-dashboard-ui-file-input-multi')
            .should('contain', 'Files Uploaded!')
        cy.checkOutput('uploadedFiles.length', 2)
    })
})
