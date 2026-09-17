import { test } from "@playwright/test";

test("Ant Design - Button", async ({ page }) => {
  await page.goto("https://ant.design/components/button/");
  await page
    .locator("#button-demo-basic")
    .getByRole("button", { name: "Primary Button", exact: true })
    .click();
});

test("Ant Design - Float button", async ({ page }) => {
  await page.goto("https://ant.design/components/float-button/");
  await page
    .locator('#float-button-demo-basic iframe[title="demo"]')
    .contentFrame()
    .getByRole("button", { name: "file-text", exact: true })
    .click();
});

test("Amplify UI - Button", async ({ page }) => {
  await page.goto("https://ui.docs.amplify.aws/react/components/button?tab=");
  await page.getByRole("button", { name: "Click me!", exact: true }).click();
});

test("Astro UXDS - Button", async ({ page }) => {
  await page.goto("https://www.astrouxds.com/components/button/");
  await page
    .getByRole("main")
    .locator("iframe")
    .contentFrame()
    .getByRole("button", { name: "Button", exact: true })
    .click();
});

test("Dell Design System - Button", async ({ page }) => {
  await page.goto(
    "https://www.delldesignsystem.com/components/button?tab=Angular",
  );
  await page
    .locator(
      'iframe[title="Developer documentation for angular components-button--docs"]',
    )
    .contentFrame()
    .getByRole("button", { name: "Button", exact: true })
    .click();
});
