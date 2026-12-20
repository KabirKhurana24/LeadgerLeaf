import { mkdirSync, copyFileSync, cpSync, readdirSync } from "node:fs";
const dir = "public/reader/";
mkdirSync(dir, { recursive: true });
for (const path of [
  "pdfjs-dist/build/pdf.worker.min.mjs",
  "tesseract.js/dist/worker.min.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
  ...readdirSync("node_modules/tesseract.js-core")
    .filter((s) => s.endsWith("-lstm.wasm.js"))
    .map((s) => "tesseract.js-core/" + s),
]) {
  copyFileSync("node_modules/" + path, dir + path.split("/").pop());
}
for (const folder of ["standard_fonts", "wasm", "cmaps"])
  cpSync("node_modules/pdfjs-dist/" + folder, dir + folder, {
    recursive: true,
  });
