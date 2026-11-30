import { Locator, Page } from '@playwright/test';

export class ShoppingCartPage {
    private readonly page: Page;

    // Locators
    private readonly cartHeading: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with live page controls
        this.cartHeading = page.getByRole('heading', { name: /Shopping Cart/ });
    }

    /**
     * Checks whether the shopping cart page is displayed.
     * @returns Promise<boolean> - true when the cart heading is visible
     */
    async isShoppingCartVisible(): Promise<boolean> {
        return this.cartHeading.isVisible();
    }

    /**
     * Checks whether a product appears in the cart.
     * @param productName - Product name to find
     * @returns Promise<boolean> - true when the product row is visible
     */
    async isProductPresent(productName: string): Promise<boolean> {
        await this.productRow(productName)
            .getByRole('link', { name: productName, exact: true })
            .first()
            .waitFor({ state: 'visible' });
        return true;
    }

    /**
     * Reads the quantity displayed for a product in the cart.
     * @param productName - Product name whose quantity is read
     * @returns Promise<string> - Displayed quantity
     */
    async getProductQuantity(productName: string): Promise<string> {
        return this.productRow(productName).getByRole('textbox').inputValue();
    }

    /**
     * Reads the unit price displayed for a product in the cart.
     * @param productName - Product name whose price is read
     * @returns Promise<string> - Displayed unit price
     */
    async getProductUnitPrice(productName: string): Promise<string> {
        return this.productRow(productName).getByRole('cell').nth(4).innerText();
    }

    /**
     * Reads the total amount displayed in the cart summary.
     * @returns Promise<string> - Displayed cart total
     */
    async getCartTotal(): Promise<string> {
        return this.page.getByRole('table')
            .last()
            .getByRole('row')
            .last()
            .getByRole('cell')
            .last()
            .innerText();
    }

    private productRow(productName: string): Locator {
        return this.page.getByRole('row').filter({ hasText: productName });
    }
}
