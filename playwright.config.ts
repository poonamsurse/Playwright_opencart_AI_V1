
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  // Maximum time for each test (30 seconds)
  timeout: 30 * 1000,

  // Test folder location
  testDir: "./tests",

  // Run tests in parallel
  fullyParallel: true,

  // Retry failed tests in CI environment
  retries: process.env.CI ? 2 : 0,

  // Number of workers
  workers: process.env.CI ? 1 : undefined,

  // Test reporters
  reporter: [
    ["list"], // Detailed console output
    // ["line"], // One-line progress output
    // ["dot"], // Minimal console output

    ["html", { open: "never", outputFolder: "reports" }],

    // ["json", { outputFile: "reports/results.json" }],

    ["junit", { outputFile: "reports/results.xml" }],

    ["./utils/CustomReporter.ts"],

    ["allure-playwright", { outputFolder: "allure-results" }],
  ],

  // Shared settings for all tests
  use: {
    trace: "on-first-retry",

    screenshot: "only-on-failure",

    video: "retain-on-failure",

    headless: false,

    viewport: {
      width: 1280,
      height: 720,
    },

    // Ignore SSL errors if necessary
    ignoreHTTPSErrors: true,

    // Allow geolocation permissions
    permissions: ["geolocation"],
  },

  // Run only tests tagged with @master
  grep: /@master/,

  // Browser configurations
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
      },
    },

    /*
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"],
      },
    },

    {
      name: "webkit",
      use: {
        ...devices["Desktop Safari"],
      },
    },
    */
  ],
});
