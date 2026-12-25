import { test, expect } from "@playwright/test";
test("network selection, search handoff and mobile layout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Network").selectOption("Sepolia");
  await page.getByLabel("Search", { exact: true }).fill("0x123");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("Choose a type");
  await page.getByLabel("Choose a type").selectOption("Wallet");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByLabel("Wallet address")).toHaveValue("0x123");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.getByLabel("Language").click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Cüzdan");
});
test("demo stays unsigned and wallet discovery handles empty lists", async ({
  page,
}) => {
  await page.goto("/privacy");
  await page.getByRole("button", { name: "Review actions" }).click();
  await expect(page.locator("pre")).toContainText("deposit");
  await expect(page.getByText("Confirm & sign on Sepolia")).toHaveCount(0);
  await page.locator("header .connect").click();
  await expect(page.locator("dialog")).toContainText("No compatible wallet");
});
test("live receipt and report downloads", async ({ page }) => {
  await page.goto("/lens");
  await page
    .getByLabel("Transaction hash")
    .fill("0x6d9462e6d7813f8820633cb84316fa4dead2e49d6c586c4dea0a0931bf29928");
  await page.getByRole("button", { name: "Analyze" }).click();
  await expect(page.getByText("SUCCEEDED")).toBeVisible({ timeout: 22000 });
  for (const type of ["JSON", "PDF"]) {
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: type }).click();
    expect((await download).suggestedFilename()).toContain(type.toLowerCase());
  }
});

test("Sepolia STRK20 receipt and visibility matrix", async ({ page }) => {
  await page.goto("/lens");
  await page.getByLabel("Network").selectOption("Sepolia");
  await page.getByRole("button", { name: "Load STRK20 example" }).click();
  await page.getByRole("button", { name: "Analyze" }).click();
  await expect(page.getByText("SUCCEEDED")).toBeVisible({ timeout: 22000 });
  await expect(page.getByText("20120734")).toBeVisible();
  await page.getByRole("button", { name: "Protocol Action" }).click();
  await expect(
    page.locator("pre").filter({ hasText: "ExternalContractInvoked" }),
  ).toBeVisible();
  await expect(page.getByText("Protocol Protected")).toBeVisible();
});
