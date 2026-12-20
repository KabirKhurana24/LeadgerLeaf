import { chromium } from "playwright";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: existsSync("/usr/bin/chromium")
    ? "/usr/bin/chromium"
    : undefined,
});
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(20000);
  const click = (name) => p.getByRole("button", { name }).first().click();
  const see = (text) =>
    p
      .getByText(text, { exact: true })
      .filter({ visible: true })
      .first()
      .waitFor();
  const rows = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("ledgerleaf-v1")));
  await p.goto(process.env.URL || "http://localhost:3000");
  await see("Spruce Studio");
  await click("Clean invoice");
  await see("Received");
  await see("Processing");
  await click("Fieldstone Paper");
  await click("Approve draft");
  assert(await p.locator("form:invalid").count());
  await p.getByLabel("Account category").selectOption("Office supplies");
  await p.getByLabel("Tax code").selectOption("Standard");
  await p.getByLabel("Total").fill("10");
  await click("Approve draft");
  await p
    .getByRole("alert")
    .getByText(/Total must/)
    .waitFor();
  await p.getByLabel("Total").fill("286");
  await click("Approve draft");
  await see("Approved");
  await click("Invoice inbox");
  console.log("clean and approval passed");
  await click("Slow invoice");
  await see("In review");
  await click("Slow invoice");
  await see("In review");
  await p.reload();
  await see("In review");
  await click("Atlas Design");
  await click("Approve draft");
  assert.equal(await p.getByLabel("Vendor").inputValue(), "");
  await click("Invoice inbox");
  await click("Slow invoice");
  await see("Draft bill");
  await p.reload();
  await see("5 credits used");
  assert.equal((await rows()).length, 5);
  console.log("duplicate and refresh passed");
  await click("Unreadable invoice");
  await see("Failed");
  await click("INV-1045");
  await see("Upload replacement");
  assert(!(await rows())[0].bill);
  await see("5 credits used");
  const file = {
    name: "replacement.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("invalid"),
  };
  await p.locator("input[type=file]").first().setInputFiles(file);
  await p.locator("button.row").first().getByText("Failed").waitFor();
  await see("5 credits used");
  p.once("dialog", (d) => d.accept());
  await click("Reset demo");
  await see("3 credits used");
  await p.setViewportSize({ width: 375, height: 800 });
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= 375));
  console.log(
    "failure, replacement, file deduplication, reset and mobile width passed",
  );
} finally {
  await browser.close();
}
