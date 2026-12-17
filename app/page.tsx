"use client";
import { useEffect, useState, useRef } from "react";
import {
  RotateCcw,
  Coins,
  Upload,
  ArrowUpRight,
  Zap,
  Clock3,
  FileWarning,
  Search,
  ListFilter,
  ChevronRight,
  ArrowLeft,
  Trash2,
  Check,
  CircleCheck,
  Layers,
  Orbit,
  Mountain,
  FileText,
  LoaderCircle,
  AlertCircle,
  Plus,
} from "lucide-react";
import {
  Bill,
  Invoice,
  status,
  complete,
  examples,
  watch,
  vendors,
} from "./docuread";
const key = "ledgerleaf-v1";
const samples = ["Clean invoice", "Slow invoice", "Unreadable invoice"];
const money = (n: string) =>
  Number(n).toLocaleString("en-US", { style: "currency", currency: "USD" });
const states = [
  "Received",
  "Processing",
  "In review",
  "Draft ready",
  "Approved",
  "Failed",
];
function Badge({ value }: { value: string }) {
  const idx = states.indexOf(value);
  const Icon = [
    Clock3,
    LoaderCircle,
    Clock3,
    FileText,
    CircleCheck,
    AlertCircle,
  ][idx];
  return (
    <span className={"badge b" + idx}>
      <Icon size={14} />
      {value}
    </span>
  );
}
export default function Page() {
  const [rows, setRows] = useState<Invoice[]>([]);
  const [now, time] = useState(0),
    [active, open] = useState(""),
    [message, tell] = useState(""),
    [query, search] = useState(""),
    [filter, choose] = useState(""),
    [drag, hover] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const t = Date.now();
    setRows(JSON.parse(localStorage.getItem(key) || "null") ?? examples(t));
    function tick(n: number) {
      time(n);
      setRows((old) =>
        old.some((i) => !i.bill && status(i, n) === "Draft ready")
          ? old.map((i) => complete(i, n))
          : old,
      );
    }
    tick(t);
    return watch(tick);
  }, []);
  useEffect(() => {
    if (now) localStorage.setItem(key, JSON.stringify(rows));
  }, [rows, !!now]);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => tell(""), 4500);
      return () => clearTimeout(t);
    }
  }, [message]);
  function clear() {
    open("");
    search("");
    choose("");
    window.scrollTo(0, 0);
  }
  function add(id: string, name: string, kind: number) {
    clear();
    const previous = rows.find((i) => i.id === id);
    if (previous) {
      tell("Already received · Showing " + previous.ref);
      open(id);
      return;
    }
    tell("");
    const start = Date.now();
    time(start);
    setRows((old) => [
      { id, name, kind, start, ref: "INV-" + (1040 + old.length) },
      ...old,
    ]);
  }
  async function upload(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/") && file.type !== "application/pdf")
      return tell("Choose a PDF or image.");
    const hash = await crypto.subtle.digest(
      "SHA-256",
      await file.arrayBuffer(),
    );
    add(
      Array.from(new Uint8Array(hash)).join("-"),
      file.name,
      /unreadable/i.test(file.name) ? 2 : /slow/i.test(file.name) ? 1 : 0,
    );
  }
  const current = rows.find((i) => i.id === active);
  const visible = rows.filter(
    (i) =>
      (!filter || status(i, now) === filter) &&
      [i.name, i.ref, i.bill?.vendor]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const browse = () => input.current?.click();
  return (
    <>
      <header>
        <nav>
          <strong>
            <svg width="34" height="34" viewBox="0 0 34 34">
              <path fill="#168457" d="M2 5Q18 4 16 21Q1 21 2 5" />
              <path fill="#064d38" d="M17 29Q15 8 33 3Q35 25 17 29" />
              <path fill="#75b977" d="M2 18Q13 18 16 30Q3 31 2 18" />
            </svg>
            LedgerLeaf
          </strong>
          <small>Demo workspace</small>
          <span className="credits">
            <Coins size={17} />
            {rows.filter((i) => i.bill).length} credits used
          </span>
          <button
            className="reset"
            onClick={() => {
              if (confirm("Reset all changes and restore the example inbox?")) {
                clear();
                setRows(examples(Date.now()));
                tell("Demo reset");
              }
            }}
          >
            <RotateCcw size={16} />
            Reset demo
          </button>
          <b className="avatar">JD</b>
        </nav>
      </header>
      <input
        hidden
        ref={input}
        type="file"
        accept="image/*,application/pdf"
        onChange={(e) => {
          upload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {message && <aside role="status">{message}</aside>}
      {current ? (
        <main className="detail">
          <button onClick={clear}>
            <ArrowLeft size={17} />
            Invoice inbox
          </button>
          <div className="bar">
            <h1>{current.bill ? "Draft bill" : current.name}</h1>
            <Badge value={status(current, now)} />
          </div>
          <p>
            {current.ref} · {current.bill ? "1 credit used" : "No charge"} ·{" "}
            {new Date(current.start).toLocaleString()}
          </p>
          {current.bill ? (
            <Editor
              invoice={current}
              save={(patch) =>
                setRows((old) =>
                  old.map((i) => (i.id === active ? { ...i, ...patch } : i)),
                )
              }
            />
          ) : (
            <section className="panel">
              {current.kind === 2 && status(current, now) === "Failed" ? (
                <>
                  <h2>We couldn’t read this invoice</h2>
                  <p>
                    Upload a clearer PDF or image with all four corners visible.
                    No draft was created.
                  </p>
                  <button className="primary" onClick={browse}>
                    Upload replacement
                  </button>
                </>
              ) : (
                <>
                  <h2>
                    {status(current, now) === "In review"
                      ? "A reviewer is checking the invoice"
                      : "Preparing your draft"}
                  </h2>
                  <p>Your draft will appear here automatically.</p>
                </>
              )}
            </section>
          )}
        </main>
      ) : (
        <main>
          <h1>Invoice inbox</h1>
          <p>Upload invoices, track their progress, and review draft bills.</p>
          <div
            className={"drop " + (drag ? "drag" : "")}
            onDragOver={(e) => {
              e.preventDefault();
              hover(true);
            }}
            onDragLeave={() => hover(false)}
            onDrop={(e) => {
              e.preventDefault();
              hover(false);
              upload(e.dataTransfer.files[0]);
            }}
          >
            <Art />
            <div>
              <h2>Drop an invoice here</h2>
              <p>PDF or image files</p>
            </div>
            <button className="primary" onClick={browse}>
              <Upload size={18} />
              Upload invoice
            </button>
          </div>
          <h3>Try a sample invoice</h3>
          <div className="samples">
            {samples.map((s, k) => {
              const Icon = [Zap, Clock3, FileWarning][k];
              return (
                <button key={s} onClick={() => add("sample" + k, s, k)}>
                  <i className={"tile t" + k}>
                    <Icon size={21} />
                  </i>
                  <div>
                    {s}
                    <p>
                      {
                        [
                          "Straight to draft",
                          "Requires human review",
                          "Fails extraction",
                        ][k]
                      }
                    </p>
                  </div>
                  <ArrowUpRight size={18} />
                </button>
              );
            })}
          </div>
          <section>
            <div className="bar">
              <h2>
                Invoices <em>{visible.length}</em>
              </h2>
              <label className="search">
                <Search size={17} />
                <input
                  type="search"
                  placeholder="Search invoices..."
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <label className="filter">
                <ListFilter size={17} />
                {filter || "All statuses"}
                <ChevronRight size={15} />
                <select
                  aria-label="Status"
                  value={filter}
                  onChange={(e) => choose(e.target.value)}
                >
                  <option value="">All statuses</option>
                  {states.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="row headings">
              <span>Invoice</span>
              <span>Received ↓</span>
              <span>Amount</span>
              <span>Status</span>
              <span>Credits</span>
            </div>
            {visible.map((i) => {
              const Logo =
                [Layers, Orbit, Mountain][
                  vendors.indexOf(i.bill?.vendor || "")
                ] || FileText;
              return (
                <button
                  key={i.id}
                  className="row"
                  onClick={() => {
                    open(i.id);
                    window.scrollTo(0, 0);
                  }}
                >
                  <div className="name">
                    <i className={"logo l" + i.kind}>
                      <Logo size={21} />
                    </i>
                    <div>
                      <b>
                        {i.bill?.vendor ||
                          (i.kind === 1 && i.bill ? "Atlas Design" : i.name)}
                      </b>
                      <p>{i.ref}</p>
                    </div>
                  </div>
                  <span>
                    {new Date(i.start).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                  <b>{i.bill ? money(i.bill.total) : "—"}</b>
                  <Badge value={status(i, now)} />
                  <span>{i.bill ? "1 used" : "No charge"}</span>
                  <ChevronRight size={18} />
                </button>
              );
            })}
            {!visible.length && <p className="empty">No matching invoices</p>}
          </section>
        </main>
      )}
    </>
  );
}
function Art() {
  return (
    <svg
      className="art"
      viewBox="0 0 150 115"
      fill="none"
      stroke="#227657"
      strokeWidth="1.7"
      strokeLinecap="round"
    >
      <rect
        x="32"
        y="21"
        width="62"
        height="79"
        rx="7"
        transform="rotate(-14 63 60)"
        fill="#97d8af"
      />
      <g transform="rotate(8 79 56)">
        <path
          fill="white"
          d="M47 21Q47 14 54 14H94L110 30V90Q110 97 103 97H54Q47 97 47 90Z"
        />
        <path fill="#bce9cd" d="M94 14V26Q94 30 98 30H110" />
        <path strokeWidth="3" d="M59 32h19M59 48h38M59 58h38M59 68h20" />
        <path d="M59 82h12" />
      </g>
      <circle cx="106" cy="82" r="20" fill="#11734e" />
      <path stroke="white" strokeWidth="2.6" d="M106 91V73m-7 7 7-7 7 7" />
      <path
        fill="#9bddaa"
        d="M21 12q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10M131 36q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8"
      />
      <path d="m14 76-7 3m10 5-4 6M121 16l4-6" />
    </svg>
  );
}
function Editor({
  invoice,
  save,
}: {
  invoice: Invoice;
  save: (patch: Partial<Invoice>) => void;
}) {
  const b = invoice.bill!;
  const edit = (patch: Partial<Bill>) => save({ bill: { ...b, ...patch } });
  const cents = (s: string) => Math.round(Number(s) * 100);
  const sum = b.lines.reduce((n, l) => n + cents(l.amount), 0) + cents(b.tax);
  const [error, setError] = useState("");
  const options = (
    label: string,
    key: "vendor" | "account" | "code",
    list: string[],
  ) => (
    <label>
      {label}
      <select
        required
        value={b[key]}
        onChange={(e) => edit({ [key]: e.target.value })}
      >
        <option value="">Select {label.toLowerCase()}</option>
        {list.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    </label>
  );
  const amount = (label: string, value: string, set: (v: string) => void) => (
    <input
      aria-label={label}
      required
      type="number"
      min="0"
      max="999999999"
      step=".01"
      value={value}
      onChange={(e) => set(e.target.value)}
    />
  );
  return (
    <form
      className="panel"
      onChange={() => setError("")}
      onSubmit={(e) => {
        e.preventDefault();
        if (b.lines.some((l) => !l.name.trim()))
          return setError("Enter a description for every item.");
        if (sum !== cents(b.total) || sum <= 0)
          return setError(
            "Total must be positive and match items plus tax (" +
              money(String(sum / 100)) +
              ").",
          );
        save({ approved: Date.now() });
      }}
    >
      <fieldset disabled={!!invoice.approved}>
        <h2>Bill details</h2>
        {invoice.kind === 1 && !b.vendor && (
          <p className="warning">
            Two vendors match Atlas Design. Choose the correct vendor before
            approving.
          </p>
        )}
        <div className="pair">
          {options("Vendor", "vendor", vendors)}
          <label>
            Invoice date
            <input
              type="date"
              required
              value={b.date}
              onChange={(e) => edit({ date: e.target.value })}
            />
          </label>
          {options("Account category", "account", [
            "Office supplies",
            "Design services",
            "Shipping",
            "Equipment",
          ])}
          {options("Tax code", "code", ["Standard", "Reduced", "Exempt"])}
        </div>
        <h2>Line items</h2>
        {b.lines.map((line, k) => {
          const change = (patch: Partial<typeof line>) =>
            edit({
              lines: b.lines.map((l, j) => (k === j ? { ...l, ...patch } : l)),
            });
          return (
            <div key={k} className="line">
              <label>
                Description
                <input
                  required
                  value={line.name}
                  onChange={(e) => change({ name: e.target.value })}
                />
              </label>
              <label>
                Amount ($)
                {amount("Amount", line.amount, (amount) => change({ amount }))}
              </label>
              <button
                type="button"
                aria-label="Remove item"
                disabled={b.lines.length === 1}
                onClick={() =>
                  edit({ lines: b.lines.filter((l) => l !== line) })
                }
              >
                <Trash2 size={18} />
              </button>
            </div>
          );
        })}
        <button
          type="button"
          onClick={() =>
            edit({ lines: [...b.lines, { name: "", amount: "" }] })
          }
        >
          <Plus size={16} />
          Add item
        </button>
        <div className="pair">
          <label>Tax ($){amount("Tax", b.tax, (tax) => edit({ tax }))}</label>
          <label>
            Total ($){amount("Total", b.total, (total) => edit({ total }))}
          </label>
        </div>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <footer>
        {invoice.approved
          ? "Approved · Nothing posted or paid"
          : "Demo only · No posting or payment"}
        {!invoice.approved && (
          <button className="primary">
            <Check size={17} />
            Approve draft
          </button>
        )}
      </footer>
    </form>
  );
}
