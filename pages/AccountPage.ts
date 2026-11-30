import { Locator, Page } from '@playwright/test';

export class AccountPage {
    private readonly page: Page;

    // Locators
    private readonly accountDashboardHeading: Locator;
    private readonly logoutConfirmationHeading: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with live page controls
        this.accountDashboardHeading = page.getByRole('heading', { name: 'My Account', exact: true }).first();
        this.logoutConfirmationHeading = page.getByRole('heading', { name: 'Account Logout', exact: true });
    }

    /**
     * Checks whether the customer account dashboard is displayed.
     * @returns Promise<boolean> - true when the account dashboard is visible
     */
    async isAccountDashboardVisible(): Promise<boolean> {
        return this.accountDashboardHeading.isVisible();
    }

    /**
     * Checks whether the logout confirmation is displayed.
     * @returns Promise<boolean> - true when the logout confirmation is visible
     */
    async isLogoutConfirmationVisible(): Promise<boolean> {
        return this.logoutConfirmationHeading.isVisible();
    }
}
