import { Locator, Page } from '@playwright/test';

export class LoginPage {
    private readonly page: Page;

    // Locators
    private readonly emailField: Locator;
    private readonly passwordField: Locator;
    private readonly loginButton: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with live page controls
        this.emailField = page.getByRole('textbox', { name: 'E-Mail Address' });
        this.passwordField = page.getByRole('textbox', { name: 'Password' });
        this.loginButton = page.getByRole('button', { name: 'Login', exact: true });
    }

    /**
     * Submits the customer login form.
     * @param email - Registered customer email
     * @param password - Registered customer password
     */
    async login(email: string, password: string): Promise<void> {
        try {
            await this.emailField.fill(email);
            await this.passwordField.fill(password);
            await this.loginButton.click();
        } catch (error) {
            console.error('Customer login form submission failed:', error);
            throw error;
        }
    }
}
