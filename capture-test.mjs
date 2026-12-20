import { chromium } from "playwright";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const forma = JSON.parse(readFileSync("package.json")).name === "forma";
const browser = await chromium.launch({
  executablePath: existsSync("/usr/bin/chromium")
    ? "/usr/bin/chromium"
    : undefined,
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  const p = await browser.newPage();
  const key = forma ? "forma-capture" : "ledgerleaf-v1";
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto(process.env.URL || "http://localhost:3000");
  if (forma) {
    await click("Finance");
    await click("Bill capture");
  }
  await p.getByText("Spruce Studio").first().waitFor();
  const picker = p.locator("input[type=file]").first();
  const img = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1300;
    c.height = 920;
    const g = c.getContext("2d");
    g.fillStyle = "white";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "black";
    g.font = "42px Arial";
    [
      "River Stationery",
      "Invoice Number: RS-842",
      "Invoice Date: 2026-03-15",
      "Description                 Amount",
      "Writing paper              $70.00",
      "Tax                            $7.00",
      "Total                         $77.00",
    ].forEach((r, i) => g.fillText(r, 90, 105 + 95 * i));
    return c.toDataURL();
  });
  const file = {
    name: "scan.png",
    mimeType: "image/png",
    buffer: Buffer.from(img.split(",")[1], "base64"),
  };
  await picker.setInputFiles(file);
  await p.waitForFunction(
    (k) =>
      JSON.parse(localStorage.getItem(k))[0].kind === 3 &&
      !!JSON.parse(localStorage.getItem(k))[0].bill,
    key,
    { timeout: 60000 },
  );
  const entry = await p.evaluate(
    (k) => JSON.parse(localStorage.getItem(k))[0],
    key,
  );
  assert.equal(Number(entry.bill.total), 77);
  assert.equal(Number(entry.bill.tax), 7);
  assert.match(entry.bill.vendor, /River/i);
  await picker.setInputFiles(file);
  await p.getByText("Draft bill", { exact: true }).waitFor();
  assert.equal(
    await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).length, key),
    4,
  );
  await p.getByLabel("Vendor").fill("River Stationery");
  await p.getByLabel("Description").first().fill("Writing paper");
  await p.getByLabel("Account category").selectOption("Office supplies");
  await p.getByLabel("Tax code").selectOption("Standard");
  await click("Approve draft");
  await p.getByText("Approved", { exact: true }).first().waitFor();
  await click(forma ? "Bill capture" : "Invoice inbox");
  await click("Camera");
  await p.waitForFunction(() => document.querySelector("video")?.videoWidth);
  await click("Take photo");
  await click("Retake");
  await click("Close camera");
  await picker.setInputFiles({
    name: "bad.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("invalid"),
  });
  await p.locator(".row .badge").getByText("Failed").waitFor();
  await p.reload();
  if (forma) {
    await click("Finance");
    await click("Bill capture");
  }
  await p.getByText("River Stationery", { exact: true }).first().waitFor();
  assert.equal(
    await p.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)).filter((i) => i.bill).length,
      key,
    ),
    4,
  );
  console.log(
    "OCR, duplicate, approval, camera, invalid file and persistence passed",
  );
} finally {
  await browser.close();
}
