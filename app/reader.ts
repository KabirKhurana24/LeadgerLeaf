import { parse } from "./parse";
const assets = (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/reader";
export async function read(file: File, progress: (s: string) => void) {
  const root = location.origin + assets;
  let worker: import("tesseract.js").Worker | undefined;
  async function recognize(canvas: HTMLCanvasElement) {
    const { createWorker, PSM } = await import("tesseract.js");
    worker ??= await createWorker("eng", 1, {
      workerPath: root + "/worker.min.js",
      corePath: root,
      langPath: root,
      logger: (m) => {
        if (m.status === "recognizing text")
          progress("Reading text · " + Math.round(100 * m.progress) + "%");
      },
    });
    await worker.setParameters({
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
      preserve_interword_spaces: "1",
      user_defined_dpi: "220",
    });
    return (await worker.recognize(canvas)).data.text;
  }
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { alpha: false })!;
  let text = "";
  let singlePage = true;
  try {
    if (file.type === "application/pdf") {
      const pdf = await import("pdfjs-dist");
      pdf.GlobalWorkerOptions.workerSrc = root + "/pdf.worker.min.mjs";
      const task = pdf.getDocument({
        data: await file.arrayBuffer(),
        standardFontDataUrl: root + "/standard_fonts/",
        wasmUrl: root + "/wasm/",
        cMapUrl: root + "/cmaps/",
        cMapPacked: true,
      });
      try {
        const doc = await task.promise;
        singlePage = doc.numPages === 1;
        if (doc.numPages > 10)
          throw new Error("Choose a PDF with 10 pages or fewer.");
        for (let n = 1; n <= doc.numPages; n++) {
          progress("Reading page " + n + " of " + doc.numPages);
          const page = await doc.getPage(n);
          const items = (await page.getTextContent()).items;
          const rows: {
            y: number;
            parts: { x: number; end: number; s: string }[];
          }[] = [];
          for (const it of items) {
            if (!("str" in it) || !it.str.trim()) continue;
            const [, , , , x, y] = it.transform;
            let row = rows.find((r) => Math.abs(r.y - y) < 4);
            if (!row) {
              row = { y, parts: [] };
              rows.push(row);
            }
            row.parts.push({ x, end: x + it.width, s: it.str.trim() });
          }
          let body = rows
            .sort((a, b) => b.y - a.y)
            .map((r) =>
              r.parts
                .sort((a, b) => a.x - b.x)
                .map(
                  (p, i, arr) =>
                    (!i
                      ? ""
                      : p.x - arr[i - 1].end > 14
                        ? "    "
                        : p.x - arr[i - 1].end > 1
                          ? " "
                          : "") + p.s,
                )
                .join(""),
            )
            .join("\n");
          if (
            body.length < 45 ||
            !/(total|invoice|amount due|receipt)/i.test(body)
          ) {
            const v = page.getViewport({ scale: 1 }),
              viewport = page.getViewport({
                scale: 2300 / Math.max(v.width, v.height),
              });
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            await page.render({ canvas, viewport }).promise;
            body = await recognize(canvas);
          }
          text += body + "\n";
          page.cleanup();
        }
      } finally {
        await task.destroy();
      }
    } else {
      const img = await createImageBitmap(file);
      const scale = Math.min(2, 2400 / Math.max(img.width, img.height));
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.filter = "grayscale(1) contrast(1.2)";
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.close();
      text = await recognize(canvas);
    }
    const bill = parse(text);
    if (
      worker &&
      bill.lines.length === 1 &&
      !bill.lines[0].name &&
      singlePage
    ) {
      const { PSM } = await import("tesseract.js");
      await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO });
      const second = await worker.recognize(canvas);
      try {
        const extra = parse(second.data.text);
        if (extra.total === bill.total && extra.lines[0]?.name)
          bill.lines = extra.lines;
      } catch {
        /* The first pass still has a usable total. */
      }
    }
    return bill;
  } finally {
    await worker?.terminate();
    canvas.width = canvas.height = 0;
  }
}
