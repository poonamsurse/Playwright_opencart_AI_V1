import { test, expect } from '@playwright/test';
import Ajv from 'ajv';
import dotenv from 'dotenv';
import { resolve } from 'node:path';
import { Routes } from '../../api/endpoints/routes';
import apiTestData from '../../testdata/fakestore_api_testdata.json';
import { DataProvider } from '../../utils/DataReader';

const dotenvConfig = dotenv.config();
const fileEnvironment = dotenvConfig.parsed ?? {};

type Product = {
    id: number;
    title: string;
    price: number;
    description: string;
    category: string;
    image: string;
    rating: {
        rate: number;
        count: number;
    };
};

type ProductPayload = typeof apiTestData.product;

type User = {
    id: number;
    email: string;
    username: string;
    password: string;
    name: {
        firstname: string;
        lastname: string;
    };
    address: {
        city: string;
        street: string;
        number: number;
        zipcode: string;
        geolocation: {
            lat: string;
            long: string;
        };
    };
    phone: string;
    __v: number;
};

type Cart = {
    id: number;
    userId: number;
    date: string;
    products: Array<{
        productId: number;
        quantity: number;
    }>;
    __v?: number;
};

type CartPayload = typeof apiTestData.cart;
type SortOrder = 'asc' | 'desc';

test.describe('Fake Store API Tests', () => {
    // ---------------------------------------------------------
    // Configuration
    // ---------------------------------------------------------

    const BASE_URL = process.env.API_BASE_URL || Routes.BASE_URL;
    const PRODUCT_ID = Number(process.env.PRODUCT_ID ?? 1);
    const USER_ID = Number(process.env.USER_ID ?? 1);
    const CART_ID = Number(process.env.CART_ID ?? 1);
    const LIMIT = Number(process.env.LIMIT ?? 3);
    const START_DATE = process.env.START_DATE ?? '2019-12-10';
    const END_DATE = process.env.END_DATE ?? '2020-10-10';
    const VALID_USERNAME = process.env.FAKESTORE_USERNAME
        ?? fileEnvironment.FAKESTORE_USERNAME
        ?? fileEnvironment.USERNAME
        ?? '';
    const VALID_PASSWORD = process.env.FAKESTORE_PASSWORD
        ?? fileEnvironment.FAKESTORE_PASSWORD
        ?? fileEnvironment.PASSWORD
        ?? '';

    const apiUrl = (route: string): string => new URL(route, `${BASE_URL}/`).toString();

    function expectArray<T>(body: unknown, responseName: string): T[] {
        expect(Array.isArray(body), `${responseName} response should be an array`).toBe(true);
        if (!Array.isArray(body)) {
            throw new Error(`${responseName} response should be an array.`);
        }
        return body as T[];
    }

    function expectProductStructure(product: Product, responseName: string): void {
        expect(product, `${responseName} should contain the required product fields`).toMatchObject({
            id: expect.any(Number),
            title: expect.any(String),
            price: expect.any(Number),
            description: expect.any(String),
            category: expect.any(String),
            image: expect.any(String),
            rating: expect.objectContaining({
                rate: expect.any(Number),
                count: expect.any(Number),
            }),
        });
    }

    function expectIdsSorted(ids: number[], order: SortOrder, responseName: string): void {
        const sortedIds = [...ids].sort((left, right) => order === 'asc' ? left - right : right - left);
        expect(ids, `${responseName} IDs should be sorted ${order}`).toEqual(sortedIds);
    }

    function replaceRouteParameter(route: string, parameter: string, value: string | number): string {
        return route.replace(`{${parameter}}`, encodeURIComponent(String(value)));
    }

    // ---------------------------------------------------------
    // Authentication
    // ---------------------------------------------------------

    test('POST - Successful login @master @sanity @api', async ({ request }) => {
        expect(VALID_USERNAME, 'USERNAME must be configured for the successful login test').toBeTruthy();
        expect(VALID_PASSWORD, 'PASSWORD must be configured for the successful login test').toBeTruthy();

        const response = await request.post(apiUrl(Routes.AUTH_LOGIN), {
            data: {
                username: VALID_USERNAME,
                password: VALID_PASSWORD,
            },
        });

        expect(response.status(), 'valid credentials should return HTTP 201').toBe(201);

        const body = await response.json() as { token?: unknown };
        expect(typeof body.token, 'the login response token should be a string').toBe('string');
        expect((body.token as string).length, 'the login response token should not be empty').toBeGreaterThan(0);
    });

    test('POST - Invalid login @master @regression @api', async ({ request }) => {
        const response = await request.post(apiUrl(Routes.AUTH_LOGIN), {
            data: {
                username: 'invalid-test-user',
                password: 'invalid-test-password',
            },
        });

        expect(response.status(), 'invalid credentials should return HTTP 401').toBe(401);

        const errorMessage = await response.text();
        expect(errorMessage, 'the API should explain why authentication failed')
            .toBe('username or password is incorrect');
    });

    // ---------------------------------------------------------
    // Products - GET
    // ---------------------------------------------------------

    test('GET - All products @master @sanity @api', async ({ request }) => {
        const response = await request.get(apiUrl(Routes.GET_ALL_PRODUCTS));

        expect(response.status(), 'product collection should return HTTP 200').toBe(200);

        const products = expectArray<Product>(await response.json(), 'products');
        expect(products.length, 'the product collection should not be empty').toBeGreaterThan(0);

        for (const product of products) {
            expectProductStructure(product, 'product');
        }
    });

    test('GET - Product by ID @master @sanity @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.GET_PRODUCT_BY_ID, 'id', PRODUCT_ID);
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'a valid product ID should return HTTP 200').toBe(200);

        const product = await response.json() as Product;
        expectProductStructure(product, 'product by ID');
        expect(product.id, 'the response ID should match the requested ID').toBe(PRODUCT_ID);
    });

    test('GET - Products with limit @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.GET_PRODUCTS_WITH_LIMIT, 'limit', LIMIT);
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'limited products should return HTTP 200').toBe(200);

        const products = expectArray<Product>(await response.json(), 'limited products');
        expect(products.length, 'the response count should match LIMIT').toBe(LIMIT);
    });

    test('GET - Products sorted ascending @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.GET_PRODUCTS_SORTED, 'order', 'asc');
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'ascending product sort should return HTTP 200').toBe(200);

        const products = expectArray<Product>(await response.json(), 'ascending products');
        expectIdsSorted(products.map(product => product.id), 'asc', 'product');
    });

    test('GET - Products sorted descending @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.GET_PRODUCTS_SORTED, 'order', 'desc');
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'descending product sort should return HTTP 200').toBe(200);

        const products = expectArray<Product>(await response.json(), 'descending products');
        expectIdsSorted(products.map(product => product.id), 'desc', 'product');
    });

    test('GET - All product categories @master @sanity @api', async ({ request }) => {
        const response = await request.get(apiUrl(Routes.GET_ALL_CATEGORIES));

        expect(response.status(), 'product categories should return HTTP 200').toBe(200);

        const categories = expectArray<string>(await response.json(), 'product categories');
        expect(categories.length, 'the category list should not be empty').toBeGreaterThan(0);
        expect(categories.every(category => typeof category === 'string'), 'categories should be strings').toBe(true);
    });

    test('GET - Products by category @master @regression @api', async ({ request }) => {
        const category = 'electronics';
        const route = replaceRouteParameter(Routes.GET_PRODUCTS_BY_CATEGORY, 'category', category);
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'category search should return HTTP 200').toBe(200);

        const products = expectArray<Product>(await response.json(), 'category products');
        expect(products.length, 'the selected category should contain products').toBeGreaterThan(0);
        expect(products.every(product => product.category === category),
            'every returned product should belong to the requested category').toBe(true);
    });

    // ---------------------------------------------------------
    // Products - CRUD
    // ---------------------------------------------------------

    test('POST - Create product @master @regression @api', async ({ request }) => {
        const response = await request.post(apiUrl(Routes.CREATE_PRODUCT), {
            data: apiTestData.product,
        });

        expect(response.status(), 'product creation should return HTTP 201').toBe(201);

        const created = await response.json() as { id: number } & ProductPayload;
        expect(created.id, 'the create response should contain a numeric product ID').toEqual(expect.any(Number));
        expect(created, 'the create response should echo the submitted product fields')
            .toMatchObject(apiTestData.product);

        const deleteRoute = replaceRouteParameter(Routes.DELETE_PRODUCT, 'id', created.id);
        const cleanupResponse = await request.delete(apiUrl(deleteRoute));
        expect(cleanupResponse.status(), 'the created product should be cleaned up').toBe(200);
    });

    test('PUT - Update product @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.UPDATE_PRODUCT, 'id', PRODUCT_ID);
        const response = await request.put(apiUrl(route), {
            data: apiTestData.updatedProduct,
        });

        expect(response.status(), 'product update should return HTTP 200').toBe(200);

        const updated = await response.json() as { id: number } & ProductPayload;
        expect(updated.id, 'the update response should retain the requested ID').toBe(PRODUCT_ID);
        expect(updated, 'the update response should contain the submitted values')
            .toMatchObject(apiTestData.updatedProduct);
    });

    test('DELETE - Product @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.DELETE_PRODUCT, 'id', PRODUCT_ID);
        const response = await request.delete(apiUrl(route));

        expect(response.status(), 'product deletion should return HTTP 200').toBe(200);

        const deleted = await response.json() as Record<string, unknown>;
        expect(deleted, 'the API should return a non-empty deleted product representation')
            .toMatchObject({
                title: expect.any(String),
                price: expect.any(Number),
            });
    });

    // ---------------------------------------------------------
    // Users - GET
    // ---------------------------------------------------------

    test('GET - All users @master @sanity @api', async ({ request }) => {
        const response = await request.get(apiUrl(Routes.GET_ALL_USERS));

        expect(response.status(), 'user collection should return HTTP 200').toBe(200);

        const users = expectArray<User>(await response.json(), 'users');
        expect(users.length, 'the user collection should not be empty').toBeGreaterThan(0);
    });

    test('GET - User by ID @master @sanity @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.GET_USER_BY_ID, 'id', USER_ID);
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'a valid user ID should return HTTP 200').toBe(200);

        const user = await response.json() as User;
        expect(user.id, 'the response ID should match the requested ID').toBe(USER_ID);
    });

    test('GET - Users with limit @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.GET_USERS_WITH_LIMIT, 'limit', LIMIT);
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'limited users should return HTTP 200').toBe(200);

        const users = expectArray<User>(await response.json(), 'limited users');
        expect(users.length, 'the response count should match LIMIT').toBe(LIMIT);
    });

    test('GET - Users sorted ascending @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.GET_USERS_SORTED, 'order', 'asc');
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'ascending user sort should return HTTP 200').toBe(200);

        const users = expectArray<User>(await response.json(), 'ascending users');
        expectIdsSorted(users.map(user => user.id), 'asc', 'user');
    });

    test('GET - Users sorted descending @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.GET_USERS_SORTED, 'order', 'desc');
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'descending user sort should return HTTP 200').toBe(200);

        const users = expectArray<User>(await response.json(), 'descending users');
        expectIdsSorted(users.map(user => user.id), 'desc', 'user');
    });

    // ---------------------------------------------------------
    // Users - CRUD
    // ---------------------------------------------------------

    test('POST - Create user @master @regression @api', async ({ request }) => {
        const response = await request.post(apiUrl(Routes.CREATE_USER), {
            data: apiTestData.user,
        });

        expect(response.status(), 'user creation should return HTTP 201').toBe(201);

        const created = await response.json() as { id: number };
        expect(created.id, 'the create response should contain a numeric user ID').toEqual(expect.any(Number));

        const deleteRoute = replaceRouteParameter(Routes.DELETE_USER, 'id', created.id);
        const cleanupResponse = await request.delete(apiUrl(deleteRoute));
        expect(cleanupResponse.status(), 'the created user should be cleaned up').toBe(200);
    });

    test('PUT - Update user @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.UPDATE_USER, 'id', USER_ID);
        const response = await request.put(apiUrl(route), {
            data: apiTestData.updatedUser,
        });

        expect(response.status(), 'user update should return HTTP 200').toBe(200);

        const updated = await response.json() as User;
        expect(updated, 'the update response should contain the submitted user values')
            .toMatchObject(apiTestData.updatedUser);
    });

    test('DELETE - User @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.DELETE_USER, 'id', USER_ID);
        const response = await request.delete(apiUrl(route));

        expect(response.status(), 'user deletion should return HTTP 200').toBe(200);

        const deleted = await response.json() as { id: number };
        expect(deleted.id, 'the deleted user response should identify the requested user').toBe(USER_ID);
    });

    // ---------------------------------------------------------
    // Carts - GET
    // ---------------------------------------------------------

    test('GET - All carts @master @sanity @api', async ({ request }) => {
        const response = await request.get(apiUrl(Routes.GET_ALL_CARTS));

        expect(response.status(), 'cart collection should return HTTP 200').toBe(200);

        const carts = expectArray<Cart>(await response.json(), 'carts');
        expect(carts.length, 'the cart collection should not be empty').toBeGreaterThan(0);
    });

    test('GET - Cart by ID @master @sanity @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.GET_CART_BY_ID, 'id', CART_ID);
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'a valid cart ID should return HTTP 200').toBe(200);

        const cart = await response.json() as Cart;
        expect(cart.id, 'the response ID should match the requested ID').toBe(CART_ID);
    });

    test('GET - Carts by date range @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(
            replaceRouteParameter(Routes.GET_CARTS_BY_DATE_RANGE, 'startdate', START_DATE),
            'enddate',
            END_DATE,
        );
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'cart date filtering should return HTTP 200').toBe(200);

        const carts = expectArray<Cart>(await response.json(), 'date-filtered carts');
        const rangeStart = Date.parse(`${START_DATE}T00:00:00.000Z`);
        const rangeEnd = Date.parse(`${END_DATE}T23:59:59.999Z`);

        for (const cart of carts) {
            const cartDate = Date.parse(cart.date);
            expect(Number.isNaN(cartDate), 'each cart should have a parseable date').toBe(false);
            expect(cartDate, 'cart date should not precede the requested range').toBeGreaterThanOrEqual(rangeStart);
            expect(cartDate, 'cart date should not follow the requested range').toBeLessThanOrEqual(rangeEnd);
        }
    });

    test('GET - Carts for user @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.GET_USER_CART, 'userId', USER_ID);
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'user carts should return HTTP 200').toBe(200);

        const carts = expectArray<Cart>(await response.json(), 'user carts');
        expect(carts.length, 'the selected user should have carts').toBeGreaterThan(0);
        expect(carts.every(cart => cart.userId === USER_ID),
            'every returned cart should belong to the requested user').toBe(true);
    });

    test('GET - Carts with limit @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.GET_CARTS_WITH_LIMIT, 'limit', LIMIT);
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'limited carts should return HTTP 200').toBe(200);

        const carts = expectArray<Cart>(await response.json(), 'limited carts');
        expect(carts.length, 'the response count should match LIMIT').toBe(LIMIT);
    });

    test('GET - Carts sorted ascending @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.GET_CARTS_SORTED, 'order', 'asc');
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'ascending cart sort should return HTTP 200').toBe(200);

        const carts = expectArray<Cart>(await response.json(), 'ascending carts');
        expectIdsSorted(carts.map(cart => cart.id), 'asc', 'cart');
    });

    test('GET - Carts sorted descending @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.GET_CARTS_SORTED, 'order', 'desc');
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'descending cart sort should return HTTP 200').toBe(200);

        const carts = expectArray<Cart>(await response.json(), 'descending carts');
        expectIdsSorted(carts.map(cart => cart.id), 'desc', 'cart');
    });

    // ---------------------------------------------------------
    // Carts - CRUD
    // ---------------------------------------------------------

    test('POST - Create cart @master @regression @api', async ({ request }) => {
        const response = await request.post(apiUrl(Routes.CREATE_CART), {
            data: apiTestData.cart,
        });

        expect(response.status(), 'cart creation should return HTTP 201').toBe(201);

        const created = await response.json() as { id: number } & CartPayload;
        expect(created.id, 'the create response should contain a numeric cart ID').toEqual(expect.any(Number));
        expect(created, 'the create response should match the submitted user and products')
            .toMatchObject(apiTestData.cart);

        const deleteRoute = replaceRouteParameter(Routes.DELETE_CART, 'id', created.id);
        const cleanupResponse = await request.delete(apiUrl(deleteRoute));
        expect(cleanupResponse.status(), 'the created cart should be cleaned up').toBe(200);
    });

    test('PUT - Update cart @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.UPDATE_CART, 'id', CART_ID);
        const response = await request.put(apiUrl(route), {
            data: apiTestData.updatedCart,
        });

        expect(response.status(), 'cart update should return HTTP 200').toBe(200);

        const updated = await response.json() as Cart;
        expect(updated.id, 'the update response should retain the requested ID').toBe(CART_ID);
        expect(updated.userId, 'the cart should remain associated with the submitted user')
            .toBe(apiTestData.updatedCart.userId);
        expect(updated.products, 'the updated cart should contain the submitted quantity')
            .toEqual(apiTestData.updatedCart.products);
    });

    test('DELETE - Cart @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.DELETE_CART, 'id', CART_ID);
        const response = await request.delete(apiUrl(route));

        expect(response.status(), 'cart deletion should return HTTP 200').toBe(200);

        const deleted = await response.json() as { id: number };
        expect(deleted.id, 'the deleted cart response should identify the requested cart').toBe(CART_ID);
    });

    // ---------------------------------------------------------
    // JSON Schema Validation
    // ---------------------------------------------------------

    test('SCHEMA - Product response @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.GET_PRODUCT_BY_ID, 'id', PRODUCT_ID);
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'product schema request should return HTTP 200').toBe(200);

        const schema = DataProvider.readJson(resolve(process.cwd(), 'api', 'schemas', 'product_api_schema.json'));
        const validate = new Ajv().compile(schema);
        const isValid = validate(await response.json());

        expect(isValid, `product response schema validation failed: ${JSON.stringify(validate.errors)}`).toBe(true);
    });

    test('SCHEMA - User response @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.GET_USER_BY_ID, 'id', USER_ID);
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'user schema request should return HTTP 200').toBe(200);

        const schema = DataProvider.readJson(resolve(process.cwd(), 'api', 'schemas', 'user_api_schema.json'));
        const validate = new Ajv().compile(schema);
        const isValid = validate(await response.json());

        expect(isValid, `user response schema validation failed: ${JSON.stringify(validate.errors)}`).toBe(true);
    });

    test('SCHEMA - Cart response @master @regression @api', async ({ request }) => {
        const route = replaceRouteParameter(Routes.GET_CART_BY_ID, 'id', CART_ID);
        const response = await request.get(apiUrl(route));

        expect(response.status(), 'cart schema request should return HTTP 200').toBe(200);

        const schema = DataProvider.readJson(resolve(process.cwd(), 'api', 'schemas', 'cart_api_schema.json'));
        const validate = new Ajv().compile(schema);
        const isValid = validate(await response.json());

        expect(isValid, `cart response schema validation failed: ${JSON.stringify(validate.errors)}`).toBe(true);
    });

    // ---------------------------------------------------------
    // End-to-End API CRUD Workflows
    // ---------------------------------------------------------

    test('WORKFLOW - Product create, update, delete @master @regression @api', async ({ request }) => {
        const createResponse = await request.post(apiUrl(Routes.CREATE_PRODUCT), {
            data: apiTestData.product,
        });
        expect(createResponse.status(), 'workflow product creation should return HTTP 201').toBe(201);

        const created = await createResponse.json() as { id: number } & ProductPayload;
        expect(created.id, 'workflow should capture the created product ID').toEqual(expect.any(Number));

        const updateRoute = replaceRouteParameter(Routes.UPDATE_PRODUCT, 'id', created.id);
        const updateResponse = await request.put(apiUrl(updateRoute), {
            data: apiTestData.updatedProduct,
        });
        expect(updateResponse.status(), 'workflow product update should return HTTP 200').toBe(200);

        const updated = await updateResponse.json() as { id: number } & ProductPayload;
        expect(updated.id, 'workflow update should use the created product ID').toBe(created.id);
        expect(updated, 'workflow update should return the submitted product fields')
            .toMatchObject(apiTestData.updatedProduct);

        const deleteRoute = replaceRouteParameter(Routes.DELETE_PRODUCT, 'id', created.id);
        const deleteResponse = await request.delete(apiUrl(deleteRoute));
        expect(deleteResponse.status(), 'workflow product deletion should return HTTP 200').toBe(200);
    });

    test('WORKFLOW - User create, update, delete @master @regression @api', async ({ request }) => {
        const createResponse = await request.post(apiUrl(Routes.CREATE_USER), {
            data: apiTestData.user,
        });
        expect(createResponse.status(), 'workflow user creation should return HTTP 201').toBe(201);

        const created = await createResponse.json() as { id: number };
        expect(created.id, 'workflow should capture the created user ID').toEqual(expect.any(Number));

        const updateRoute = replaceRouteParameter(Routes.UPDATE_USER, 'id', created.id);
        const updateResponse = await request.put(apiUrl(updateRoute), {
            data: apiTestData.updatedUser,
        });
        expect(updateResponse.status(), 'workflow user update should return HTTP 200').toBe(200);

        const updated = await updateResponse.json() as User;
        expect(updated, 'workflow update should return the submitted user fields')
            .toMatchObject(apiTestData.updatedUser);

        const deleteRoute = replaceRouteParameter(Routes.DELETE_USER, 'id', created.id);
        const deleteResponse = await request.delete(apiUrl(deleteRoute));
        expect(deleteResponse.status(), 'workflow user deletion should return HTTP 200').toBe(200);
    });

    test('WORKFLOW - Cart create, update, delete @master @regression @api', async ({ request }) => {
        const createResponse = await request.post(apiUrl(Routes.CREATE_CART), {
            data: apiTestData.cart,
        });
        expect(createResponse.status(), 'workflow cart creation should return HTTP 201').toBe(201);

        const created = await createResponse.json() as { id: number } & CartPayload;
        expect(created.id, 'workflow should capture the created cart ID').toEqual(expect.any(Number));
        expect(created.userId, 'workflow cart should use the submitted user ID').toBe(apiTestData.cart.userId);
        expect(created.products, 'workflow cart should contain the submitted products')
            .toEqual(apiTestData.cart.products);

        const updateRoute = replaceRouteParameter(Routes.UPDATE_CART, 'id', created.id);
        const updateResponse = await request.put(apiUrl(updateRoute), {
            data: apiTestData.updatedCart,
        });
        expect(updateResponse.status(), 'workflow cart update should return HTTP 200').toBe(200);

        const updated = await updateResponse.json() as Cart;
        expect(updated.id, 'workflow update should use the created cart ID').toBe(created.id);
        expect(updated.products, 'workflow should return the updated product quantity')
            .toEqual(apiTestData.updatedCart.products);

        const deleteRoute = replaceRouteParameter(Routes.DELETE_CART, 'id', created.id);
        const deleteResponse = await request.delete(apiUrl(deleteRoute));
        expect(deleteResponse.status(), 'workflow cart deletion should return HTTP 200').toBe(200);
    });
});
