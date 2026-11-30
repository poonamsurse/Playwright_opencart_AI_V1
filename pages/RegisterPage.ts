import { Locator, Page } from '@playwright/test';

type CustomerRegistrationData = {
    firstName: string;
    lastName: string;
    email: string;
    telephone: string;
    password: string;
};

export class RegisterPage {
    private readonly page: Page;

    // Locators
    private readonly firstNameField: Locator;
    private readonly lastNameField: Locator;
    private readonly emailField: Locator;
    private readonly telephoneField: Locator;
    private readonly passwordField: Locator;
    private readonly passwordConfirmField: Locator;
    private readonly privacyPolicyCheckbox: Locator;
    private readonly continueButton: Locator;
    private readonly registrationSuccessHeading: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with live page controls
        this.firstNameField = page.getByPlaceholder('First Name');
        this.lastNameField = page.getByPlaceholder('Last Name');
        this.emailField = page.getByPlaceholder('E-Mail');
        this.telephoneField = page.getByPlaceholder('Telephone');
        this.passwordField = page.getByPlaceholder('Password', { exact: true });
        this.passwordConfirmField = page.getByPlaceholder('Password Confirm');
        this.privacyPolicyCheckbox = page.getByRole('checkbox');
        this.continueButton = page.getByRole('button', { name: 'Continue', exact: true });
        this.registrationSuccessHeading = page.getByRole('heading', { name: /Your Account Has Been Created/ });
    }

    /**
     * Completes and submits the customer registration form.
     * @param customer - Dynamically generated customer registration details
     */
    async completeRegistration(customer: CustomerRegistrationData): Promise<void> {
        try {
            await this.firstNameField.fill(customer.firstName);
            await this.lastNameField.fill(customer.lastName);
            await this.emailField.fill(customer.email);
            await this.telephoneField.fill(customer.telephone);
            await this.passwordField.fill(customer.password);
            await this.passwordConfirmField.fill(customer.password);
            await this.privacyPolicyCheckbox.check();
            await this.continueButton.click();
        } catch (error) {
            console.error('Customer registration form submission failed:', error);
            throw error;
        }
    }

    /**
     * Checks whether the account-created confirmation is displayed.
     * @returns Promise<boolean> - true when registration succeeds
     */
    async isRegistrationSuccessful(): Promise<boolean> {
        return this.registrationSuccessHeading.isVisible();
    }
}
