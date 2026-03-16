const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: 'http://localhost:8888/peopleandplaces-google-maps',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
});
