import { Locator, Page } from '@playwright/test';

export class HomePage {
    private readonly page: Page;

    // Locators
    private readonly topNavigation: Locator;
    private readonly accountMenu: Locator;
    private readonly searchBox: Locator;
    private readonly shoppingCartLink: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with live page controls
        this.topNavigation = page.getByRole('navigation').first();
        this.accountMenu = this.topNavigation.getByRole('link', { name: /My Account/ });
        this.searchBox = page.getByRole('textbox', { name: 'Search' });
        this.shoppingCartLink = this.topNavigation.getByRole('link', { name: /Shopping Cart/ });
    }

    /**
     * Opens a customer account option from the header menu.
     * @param option - Account menu option to open
     */
    async openAccountOption(option: 'Register' | 'Login' | 'Logout'): Promise<void> {
        await this.accountMenu.click();
        await this.topNavigation.getByRole('link', { name: option, exact: true }).click();
    }

    /**
     * Searches the catalog for a product.
     * @param productName - Product name to search for
     */
    async searchProduct(productName: string): Promise<void> {
        await this.searchBox.fill(productName);
        await this.searchBox.press('Enter');
    }

    /**
     * Opens the shopping cart from the header.
     */
    async openShoppingCart(): Promise<void> {
        await this.shoppingCartLink.click();
    }
}
