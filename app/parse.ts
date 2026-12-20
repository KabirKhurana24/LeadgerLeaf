import type { Bill } from "./docuread";
const prices = /[0-9]+(?:,\d{3})*(?:\.\d{1,2})?/g;
function lastMoney(line: string) {
  const clean = line.replace(/\d+(?:\.\d+)?\s*%/g, "");
  return clean.match(prices)?.pop()?.replaceAll(",", "") || "";
}
function iso(s: string) {
  const part = s.match(
    /\b(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|[A-Za-z]{3,9} \d{1,2},? \d{4}|\d{1,2} [A-Za-z]{3,9} \d{4})\b/,
  )?.[0];
  if (!part) return "";
  const nums = part.split(/[-/.]/);
  if (+nums[0] > 12 && nums[0].length < 3)
    [nums[0], nums[1]] = [nums[1], nums[0]];
  const d = Date.parse(nums.join("/"));
  return isNaN(d) ? "" : new Date(d).toLocaleDateString("sv-SE");
}
export function parse(text: string): Bill {
  const rows = text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const find = (re: RegExp) => rows.find((r) => re.test(r)) || "";
  const meta = rows.join("\n");
  const number =
    meta.match(
      /\b(?:invoice|inv|bill)\s*(?:number|no\.?|#|:|id)\s*[:#]?\s*([\w./-]*\d[\w./-]*)/i,
    )?.[1] || "";
  const date =
    iso(
      find(/\b(?:invoice\s+)?date\b(?!\s*due)/i).replace(/due date.*/i, ""),
    ) || iso(find(/\d{1,4}[-/.]\d{1,2}[-/.]\d{2,4}/));
  const due = iso(
    find(/due date|due on|payment due/i)
      .split(/due date|due on|payment due/i)
      .pop() || "",
  );
  const vendor = (
    find(/^(vendor|supplier|from)\s*:\s*\w/i) ||
    find(
      /^(?!invoice\b|bill to|tax invoice|from\b|date\b|receipt\b|order\b|page\b)(?=.*[a-z]{3})/i,
    )
  )
    .split(/\s{3,}|\s+\b(?:invoice\b|order number|date:)/i)[0]
    .replace(/^(?:from|vendor|supplier):\s*/i, "")
    .trim()
    .slice(0, 100);
  const value = (re: RegExp) =>
    rows
      .filter((r) => re.test(r))
      .map(lastMoney)
      .filter(Boolean)
      .pop() || "";
  const total =
    value(/^(?:grand total|invoice total|total amount)\b/i) ||
    value(
      /(?:^|\s)(?:grand total|invoice total|total amount|total)(?!\s*(?:due|tax|vat|qty|paid|balance))\b\s*(?:(?:USD|GBP|EUR|INR|CAD|AUD|AED|SGD)\s*)?[:₹$€£\d-]/i,
    ) ||
    value(
      /\b(?:total due|balance due|amount due|total payable|total incl|total usd)\b/i,
    );
  const tax = value(
    /(?:^|\s)(?:sales tax|tax|vat|gst|total tax)\b(?!\s*(?:id|invoice|number))/i,
  );
  const subtotal = value(/sub\s*total\b/i);
  if (
    !Number(total) ||
    !/(invoice|total|amount due|balance due|receipt)/i.test(meta)
  )
    throw new Error(
      "No invoice total found. Try a clearer photo with the full total visible.",
    );
  const header = rows.findIndex((r) =>
    /description|qty|quantity|unit price|item\s+|\bservice\b.*price/i.test(r),
  );
  const lines: Bill["lines"] = [];
  let description = "";
  for (const r of rows.slice(header + 1)) {
    if (
      /^(?:sub\s*total|tax\b|sales tax|grand total|total\b|amount due|balance due|vat\b|gst\b)/i.test(
        r,
      )
    ) {
      if (lines.length) break;
      continue;
    }
    if (
      /\b(invoice|date|total|tax|balance|order|due|phone|rate|page|shipping address|bank|number|payment)\b/i.test(
        r,
      )
    )
      continue;
    if (!/\d\.\d\d\s*$/.test(r)) {
      if (header >= 0 && !description && /^[A-Za-z][A-Za-z &.-]+$/.test(r))
        description = r;
      continue;
    }
    const name = r
      .replace(/^\s*\d+(?:\.\d+)?\s+/, "")
      .replace(/\s+[₹$€£]?\s*\d[\d,.%$€£\s]*$/, "")
      .trim();
    const label = /[a-z]{2}/i.test(name) ? name : description;
    if (label && lines.length < 80)
      lines.push({ name: label.slice(0, 160), amount: lastMoney(r) });
    description = "";
  }
  const base = subtotal || (+total - Number(tax)).toFixed(2);
  return {
    vendor,
    date,
    due,
    number,
    lines: lines.length ? lines : [{ name: "", amount: base }],
    tax: tax || "0",
    total,
    account: "",
    code: "",
    currency:
      text.match(/\b(?:CAD|AUD|INR|AED|SGD)\b/)?.[0] ||
      (/₹/.test(text)
        ? "INR"
        : /€|\bEUR\b/.test(text)
          ? "EUR"
          : /£|\bGBP\b/.test(text)
            ? "GBP"
            : "USD"),
  };
}
