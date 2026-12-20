import { expect, test } from '@playwright/test';

const viewports = [
    {
        name: 'Small mobile',
        width: 320,
        height: 568,
        padding: 16,
        headingSize: 26,
    },
    {
        name: 'Mobile',
        width: 390,
        height: 844,
        padding: 16,
        headingSize: 26,
    },
    {
        name: 'Large mobile',
        width: 430,
        height: 932,
        padding: 16,
        headingSize: 26,
    },
    {
        name: 'Small tablet',
        width: 640,
        height: 900,
        padding: 24,
        headingSize: 26,
    },
    {
        name: 'Tablet',
        width: 768,
        height: 1024,
        padding: 32,
        headingSize: 30,
    },
    {
        name: 'Laptop',
        width: 1024,
        height: 768,
        padding: 40,
        headingSize: 36,
    },
    {
        name: 'Desktop',
        width: 1440,
        height: 900,
        padding: 48,
        headingSize: 36,
    },
    {
        name: 'Large desktop',
        width: 1920,
        height: 1080,
        padding: 64,
        headingSize: 36,
    },
];

for (const viewport of viewports) {
    test(`responsive layout — ${viewport.name}`, async ({ page }) => {
        await page.setViewportSize({
            width: viewport.width,
            height: viewport.height,
        });

        await page.route(
            'https://accounts.google.com/**',

            (route) => route.abort(),
        );

        await page.goto('/sign-in');

        const container = page.locator('.app-container').first();

        await expect(container).toBeVisible();

        await expect(container).toHaveCSS(
            'padding-left',
            `${viewport.padding}px`,
        );

        await expect(container).toHaveCSS(
            'padding-right',
            `${viewport.padding}px`,
        );

        const bounds = await container.boundingBox();

        expect(bounds).not.toBeNull();

        const availableWidth = await page.evaluate(
            () => document.documentElement.clientWidth,
        );

        const expectedWidth = Math.min(availableWidth, 1440);

        expect(bounds!.width).toBeCloseTo(expectedWidth, 0);

        expect(bounds!.x).toBeCloseTo(
            (availableWidth - expectedWidth) / 2,
            0,
        );

        await expect(page.locator('.heading-section').first()).toHaveCSS(
            'font-size',
            `${viewport.headingSize}px`,
        );

        const hasHorizontalOverflow = await page.evaluate(
            () =>
                document.documentElement.scrollWidth >
                document.documentElement.clientWidth,
        );

        expect(hasHorizontalOverflow).toBe(false);
    });
}