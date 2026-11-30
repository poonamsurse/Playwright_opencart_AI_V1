/**
 * Test Case: Complete customer registration, login, and shopping journey
 *
 * Tags: @master @regression @end-to-end @web
 */

import { test, expect } from '../../fixtures/pageFixtures';
import { RandomDataUtil } from '../../utils/dataGenerator';
import { Helper } from '../../utils/helper';

test('End-to-end shopping flow @master @regression @end-to-end @web', async ({
    page,
    homePage,
    registerPage,
    loginPage,
    accountPage,
    productPage,
    shoppingCartPage,
}) => {
    const generatedCustomer = RandomDataUtil.generateCustomerRegistrationPayload();
    const customer = {
        ...generatedCustomer,
        email: `e2e-${Date.now()}-${generatedCustomer.email}`,
    };
    const product = Helper.getProductDetails();
    const uncaughtPageErrors: string[] = [];

    page.on('pageerror', error => uncaughtPageErrors.push(error.message));

    await test.step('1) Open the application', async () => {
        await expect(page).toHaveTitle('Your Store');
    });

    await test.step('2) Register a new customer with unique data', async () => {
        await homePage.openAccountOption('Register');
        await registerPage.completeRegistration(customer);
    });

    await test.step('3) Verify successful registration', async () => {
        expect(await registerPage.isRegistrationSuccessful()).toBeTruthy();
    });

    await test.step('4) Log out', async () => {
        await homePage.openAccountOption('Logout');
        expect(await accountPage.isLogoutConfirmationVisible()).toBeTruthy();
    });

    await test.step('5) Log in again with the new credentials', async () => {
        await homePage.openAccountOption('Login');
        await loginPage.login(customer.email, customer.password);
    });

    await test.step('6) Verify successful authentication', async () => {
        expect(await accountPage.isAccountDashboardVisible()).toBeTruthy();
    });

    await test.step('7) Search for the known product', async () => {
        await homePage.searchProduct(product.productName);
        expect(await productPage.isSearchResultVisible(product.productName)).toBeTruthy();
    });

    await test.step('8) Open the product details page', async () => {
        await productPage.openProductFromSearch(product.productName);
        expect(await productPage.areProductDetailsVisible(product.productName, product.totalPrice)).toBeTruthy();
    });

    await test.step('9) Add the product to the cart', async () => {
        await productPage.addToCart(product.productQuantity);
        expect(await productPage.isAddToCartConfirmed()).toBeTruthy();
    });

    await test.step('10) Open the shopping cart', async () => {
        await homePage.openShoppingCart();
        expect(await shoppingCartPage.isShoppingCartVisible()).toBeTruthy();
    });

    await test.step('11) Verify the correct product is in the cart', async () => {
        expect(await shoppingCartPage.isProductPresent(product.productName)).toBeTruthy();
    });

    await test.step('12) Verify the product quantity', async () => {
        expect(await shoppingCartPage.getProductQuantity(product.productName)).toBe(product.productQuantity);
    });

    await test.step('13) Verify the product price', async () => {
        expect(await shoppingCartPage.getProductUnitPrice(product.productName)).toBe(product.totalPrice);
    });

    await test.step('14) Verify the applicable cart total', async () => {
        expect(await shoppingCartPage.getCartTotal()).toBe(product.totalPrice);
    });

    await test.step('15) Verify the journey completes without uncaught browser errors', async () => {
        expect(uncaughtPageErrors).toEqual([]);
    });

    console.log('✅ End-to-end shopping flow completed successfully.');
});
