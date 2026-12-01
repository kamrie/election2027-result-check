import { createServer } from "node:http";
import { open, readFile } from "node:fs/promises";
import ts from "typescript";

const validation = await readFile(new URL("../../lib/submission-validation.ts", import.meta.url), "utf8");
const voteLimit = validation.match(/^export const maxVoteCount = [\d_]+;$/m)?.[0];
if (!voteLimit) throw new Error("Could not locate the application's vote limit.");

const modelFiles = new Set([
  "config.json", "generation_config.json", "preprocessor_config.json", "tokenizer_config.json", "tokenizer.json",
  "onnx/encoder_model_quantized.onnx", "onnx/decoder_model_merged_quantized.onnx",
]);
const modelPrefix = "/models/Xenova/trocr-small-handwritten/";

const files = new Map([
  ["/", ["text/html", "./index.html"]],
  ["/benchmark.js", ["text/javascript", "./benchmark.mjs"]],
  ["/read-photo.js", ["text/javascript", "../../app/submit/read-photo.ts"]],
  ["/ocr-suggestions", ["text/javascript", "../../app/submit/ocr-suggestions.ts"]],
  ["/tesseract-browser.js", ["text/javascript", "../../node_modules/tesseract.js/dist/tesseract.esm.min.js"]],
]);

createServer(async (request, response) => {
  if (request.url?.startsWith(modelPrefix)) {
    const name = request.url.slice(modelPrefix.length);
    if (!modelFiles.has(name)) {
      response.writeHead(404).end();
      return;
    }
    try {
      const file = await open(new URL("../../data/ocr-benchmark/model/" + name, import.meta.url));
      const stream = file.createReadStream();
      response.on("close", () => stream.destroy());
      stream.on("error", () => response.destroy());
      response.writeHead(200, { "Content-Type": name.endsWith(".json") ? "application/json" : "application/octet-stream" });
      stream.pipe(response);
    } catch {
      response.writeHead(404).end();
    }
    return;
  }
  if (request.url === "/vote-limit.js") {
    response.writeHead(200, { "Content-Type": "text/javascript" }).end(voteLimit);
    return;
  }
  if (request.url === "/tesseract.js") {
    response.writeHead(200, { "Content-Type": "text/javascript" }).end(
      'import Tesseract from "./tesseract-browser.js"; export const { createWorker, OEM, PSM } = Tesseract;',
    );
    return;
  }
  const entry = files.get(request.url);
  if (!entry) {
    response.writeHead(404).end();
    return;
  }
  const [type, path] = entry;
  try {
    const source = await readFile(new URL(path, import.meta.url), "utf8");
    const body = path.endsWith(".ts") ? ts.transpileModule(source, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
    }).outputText : source;
    response.writeHead(200, { "Content-Type": type }).end(body);
  } catch {
    response.writeHead(500).end("Could not load benchmark file.");
  }
}).listen(3277, "127.0.0.1", () => {
  console.log("OCR benchmark available at http://127.0.0.1:3277");
});
