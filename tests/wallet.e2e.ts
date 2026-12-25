import { test, expect } from "@playwright/test";
test("injected wallet requires review and explicit confirmation on Sepolia", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const state = window as unknown as Record<string, unknown>;
    state.sent = 0;
    state.starknet_test = {
      name: "Test wallet",
      id: "test",
      version: "1.0",
      icon: "",
      on() {},
      async request({ type }: { type: string }) {
        if (type === "wallet_requestAccounts") return ["0x123"];
        if (type === "wallet_requestChainId") return "0x534e5f5345504f4c4941";
        if (type === "wallet_supportedWalletApi") return ["0.10.4"];
        if (type === "wallet_strk20InvokeTransaction") {
          state.sent = Number(state.sent) + 1;
          return { transaction_hash: "0x456" };
        }
        throw Error("unsupported");
      },
    };
  });
  await page.goto("/privacy");
  await page.locator("header .connect").click();
  await page.getByRole("button", { name: "Test wallet" }).click();
  const live = page.getByRole("button", { name: "Sepolia Live Mode" });
  await expect(live).toBeDisabled();
  await page.getByLabel("Network").selectOption("Sepolia");
  await live.click();
  await page.getByRole("button", { name: "Review actions" }).click();
  expect(await page.evaluate(() => Reflect.get(window, "sent"))).toBe(0);
  await page.getByRole("button", { name: "Confirm & sign on Sepolia" }).click();
  await expect(page.locator("pre")).toContainText("0x456");
  expect(await page.evaluate(() => Reflect.get(window, "sent"))).toBe(1);
});
