import { Locator, Page } from '@playwright/test';

export class ProductPage {
    private readonly page: Page;

    // Locators
    private readonly quantityField: Locator;
    private readonly addToCartButton: Locator;
    private readonly addToCartConfirmation: Locator;

    constructor(page: Page) {
        this.page = page;

        // Initialize locators with live page controls
        this.quantityField = page.getByRole('textbox', { name: 'Qty' });
        this.addToCartButton = page.getByRole('button', { name: 'Add to Cart', exact: true });
        this.addToCartConfirmation = page.getByText('Success: You have added', { exact: false });
    }

    /**
     * Checks whether the search results contain the expected product.
     * @param productName - Product name to find
     * @returns Promise<boolean> - true when the expected search result is visible
     */
    async isSearchResultVisible(productName: string): Promise<boolean> {
        await this.page.getByRole('heading', { name: productName, exact: true }).waitFor({ state: 'visible' });
        return true;
    }

    /**
     * Opens the exact product heading from search results.
     * @param productName - Product name to open
     */
    async openProductFromSearch(productName: string): Promise<void> {
        const productLink = this.page.getByRole('heading', { name: productName, exact: true })
            .getByRole('link', { name: productName, exact: true });

        await Promise.all([
            this.page.waitForURL(/route=product\/product/),
            productLink.click(),
        ]);
    }

    /**
     * Checks that the product details and expected price are displayed.
     * @param productName - Product name to verify
     * @param price - Expected displayed product price
     * @returns Promise<boolean> - true when the name and price are visible
     */
    async areProductDetailsVisible(productName: string, price: string): Promise<boolean> {
        const productNameHeading = this.page.getByRole('heading', { name: productName, exact: true });
        const productPriceHeading = this.page.getByRole('heading', { name: price, exact: true });

        await Promise.all([
            productNameHeading.waitFor({ state: 'visible' }),
            productPriceHeading.waitFor({ state: 'visible' }),
        ]);
        return true;
    }

    /**
     * Adds the product to the cart using the requested quantity.
     * @param quantity - Quantity to add
     */
    async addToCart(quantity: string): Promise<void> {
        await this.quantityField.fill(quantity);
        await this.addToCartButton.click();
    }

    /**
     * Checks whether the product-added confirmation is displayed.
     * @returns Promise<boolean> - true when the confirmation is visible
     */
    async isAddToCartConfirmed(): Promise<boolean> {
        await this.addToCartConfirmation.waitFor({ state: 'visible' });
        return true;
    }
}
