export const vendors = [
  "Spruce Studio",
  "Orbit Supply",
  "Peak Logistics",
  "Fieldstone Paper",
  "Atlas Design Ltd",
  "Atlas Design Co.",
];
export type Bill = {
  number?: string;
  due?: string;
  currency?: string;
  vendor: string;
  date: string;
  lines: { name: string; amount: string }[];
  tax: string;
  total: string;
  account: string;
  code: string;
};
export type Invoice = {
  failure?: string;
  progress?: string;
  id: string;
  ref: string;
  name: string;
  kind: number;
  start: number;
  bill?: Bill;
  approved?: number;
};
export function status(i: Invoice, now: number) {
  const elapsed = now - i.start;
  if (i.approved) return "Approved";
  if (i.bill) return "Draft ready";
  if (i.kind === 3)
    return i.failure ? "Failed" : elapsed < 400 ? "Received" : "Processing";
  if (elapsed < 1000) return "Received";
  if (elapsed < 3500) return "Processing";
  if (i.kind === 2 && !i.id.startsWith("example")) return "Failed";
  if (i.kind === 1 && elapsed < 15500) return "In review";
  return "Draft ready";
}
export function complete(i: Invoice, now: number): Invoice {
  if (i.bill || status(i, now) !== "Draft ready") return i;
  const index = i.id.startsWith("example")
    ? i.kind
    : i.kind === 1
      ? 4
      : i.kind === 0
        ? 3
        : i.kind;
  const amount = [1100, 320, 650, 240, 800][index];
  const description = [
    "Design services",
    "Office supplies",
    "Freight delivery",
    "Recycled paper",
    "Brand design",
  ][index];
  return {
    ...i,
    bill: {
      vendor: index === 4 ? "" : vendors[index],
      date: new Date(i.start).toISOString().slice(0, 10),
      lines: [
        { name: description, amount: String(amount) },
        { name: "Handling", amount: "20" },
      ],
      tax: ((amount + 20) * 0.1).toFixed(2),
      total: ((amount + 20) * 1.1).toFixed(2),
      account: "",
      code: "",
    },
  };
}
// Each attempt owns a single draft. Its presence is the credit receipt.
export function watch(receive: (now: number) => void) {
  const timer = setInterval(() => receive(Date.now()), 250);
  return () => clearInterval(timer);
}
export function examples(now: number) {
  return [0, 1, 2].map((index) => {
    const i: Invoice = {
      id: "example" + index,
      ref: "INV-" + (1042 - index),
      name: vendors[index] + ".pdf",
      kind: index,
      start: now - [720000, 3600000, 86400000][index],
    };
    const ready = complete(i, now);
    return index === 1
      ? {
          ...ready,
          approved: now - 600000,
          bill: {
            ...ready.bill!,
            account: "Office supplies",
            code: "Standard",
          },
        }
      : ready;
  });
}
