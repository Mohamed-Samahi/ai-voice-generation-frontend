import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: './tests/e2e',

    fullyParallel: false,

    workers: 1,

    retries: 0,

    use: {
        baseURL: 'http://localhost:3001',

        trace: 'retain-on-failure',
    },

    projects: [
        {
            name: 'chromium',

            use: {
                ...devices['Desktop Chrome'],
            },
        },

        {
            name: 'mobile-webkit',

            use: {
                ...devices['iPhone 13'],
            },

            testMatch: [
                '**/onboarding.spec.ts',
                '**/corrections.spec.ts',
                '**/recordings.spec.ts',
                '**/account-deletion.spec.ts',
            ],
        },
    ],

    webServer: {
        command: 'npm run dev',

        url: 'http://localhost:3001',

        reuseExistingServer: false,

        timeout: 120_000,

        env: {
            API_ORIGIN: 'http://127.0.0.1:43123',

            AUTH_COOKIE_NAME: 'voice_session',

            GOOGLE_CLIENT_ID:
                'test-client.apps.googleusercontent.com',
        },
    },
});