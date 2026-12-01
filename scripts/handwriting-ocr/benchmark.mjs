import { createWorker, OEM, PSM } from "tesseract.js";
import { readPhoto } from "./read-photo.js";

const form = document.querySelector("form");
const report = document.querySelector("#report");
const totals = new Set(["accredited", "valid", "rejected"]);
const numeric = /^(?:0|[1-9][0-9]{0,9})$/;
const model = "Xenova/trocr-small-handwritten";
const revision = "02bea33";

function crop(bitmap, box, filter = "none", padding = 8) {
  const [x, y, width, height] = box;
  const canvas = document.createElement("canvas");
  const scale = Math.min(3, 512 / Math.max(width, height));
  canvas.width = Math.ceil(width * scale) + padding * 2;
  canvas.height = Math.ceil(height * scale) + padding * 2;
  const context = canvas.getContext("2d");
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.filter = filter;
  context.drawImage(bitmap, x, y, width, height, padding, padding, width * scale, height * scale);
  return canvas;
}

function checkFields(fields, bitmap) {
  if (!Array.isArray(fields) || !fields.length || fields.length > 100) throw Error("Provide 1 to 100 fields.");
  const keys = new Set();
  for (const { key, expected, labelBox, scoreBox } of fields) {
    if (typeof key !== "string" || !/^[a-zA-Z]{1,12}$/.test(key) || keys.has(key) || !numeric.test(String(expected))) {
      throw Error("Each field needs a unique abbreviation or total key and a manually transcribed integer.");
    }
    keys.add(key);
    if (!labelBox && !scoreBox) continue;
    for (const box of [labelBox, scoreBox]) {
      if (!Array.isArray(box) || box.length !== 4 || !box.every(Number.isSafeInteger)) throw Error("Invalid crop coordinates.");
      const [x, y, w, h] = box;
      if (x < 0 || y < 0 || w < 1 || h < 1 || x + w > bitmap.width || y + h > bitmap.height) throw Error("Crop outside image.");
    }
    const [lx, ly, lw, lh] = labelBox;
    const [sx, sy, , sh] = scoreBox;
    const overlap = Math.min(ly + lh, sy + sh) - Math.max(ly, sy);
    if (lx + lw > sx || overlap < Math.min(lh, sh) * 0.7) throw Error("Label and score crops must align in the same row.");
  }
}

function count(rows, column) {
  const summary = { correct: 0, wrong: 0, empty: 0 };
  for (const row of rows) summary[row[column] == null ? "empty" : row[column] === row.expected ? "correct" : "wrong"]++;
  return summary;
}

async function measureMemory() {
  if (typeof performance.measureUserAgentSpecificMemory !== "function") return null;
  try { return (await performance.measureUserAgentSpecificMemory()).bytes; } catch { return null; }
}

async function compare(file, fields) {
  const bitmap = await createImageBitmap(file);
  let labelWorker;
  let recognizer;
  try {
    checkFields(fields, bitmap);
    const parties = fields.filter(({ key }) => !totals.has(key))
      .map(({ key }, i) => ({ abbreviation: key, name: key, id: i + 1 }));
    const rows = fields.map(({ key, expected }) => ({ key, expected: String(expected), baseline: null, prototype: null }));
    const baselineStart = performance.now();
    const baseline = await readPhoto(file, parties, new AbortController().signal, () => {});
    const baselineMs = Math.round(performance.now() - baselineStart);
    for (const row of rows) {
      const id = totals.has(row.key) ? row.key : parties.find(({ abbreviation }) => abbreviation === row.key).id;
      row.baseline = row.prototype = baseline.get(id) ?? null;
    }
    const baselineReport = { baselineMs, baseline: count(rows, "baseline") };
    report.textContent = JSON.stringify(baselineReport, null, 2) + "\nLoading TrOCR…";

    const memoryBefore = await measureMemory();
    const loadStart = performance.now();
    const { env, pipeline } = await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js");
    env.allowLocalModels = true;
    env.localModelPath = new URL("/models/", location.href).href;
    recognizer = await pipeline("image-to-text", model, { device: "wasm", dtype: "q8", revision });
    const modelLoadMs = Math.round(performance.now() - loadStart);
    const inferenceStart = performance.now();
    labelWorker = await createWorker("eng", OEM.LSTM_ONLY);
    await labelWorker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_WORD });

    for (const [index, field] of fields.entries()) {
      const row = rows[index];
      if (row.baseline !== null || totals.has(row.key) || !field.labelBox) continue;
      const { data } = await labelWorker.recognize(crop(bitmap, field.labelBox));
      if (data.confidence < 85 || data.text.trim().toUpperCase() !== row.key.toUpperCase()) {
        row.note = "Printed party label did not match.";
        continue;
      }
      const views = [crop(bitmap, field.scoreBox), crop(bitmap, field.scoreBox, "grayscale(100%) contrast(1.5)", 16)];
      const reads = [];
      for (const view of views) {
        const [result] = await recognizer(view, { max_new_tokens: 12 });
        reads.push(result.generated_text.trim());
      }
      row.modelReads = reads;
      const [value, second] = reads;
      if (value === second && numeric.test(value) && Number(value) <= 2_147_483_647) row.prototype = value;
      else row.note = "The two views did not agree on a valid integer.";
    }
    const comparison = {
      ...baselineReport, modelLoadMs, labelAndInferenceMs: Math.round(performance.now() - inferenceStart),
      memoryBefore, memoryAfter: await measureMemory(), prototype: count(rows, "prototype"), rows,
    };
    report.textContent = JSON.stringify(comparison, null, 2);
    const suggestions = document.querySelector("#suggestions");
    suggestions.replaceChildren();
    for (const row of rows) {
      const label = document.createElement("label");
      label.textContent = row.key + " ";
      const input = document.createElement("input");
      input.inputMode = "numeric";
      input.value = row.prototype ?? "";
      label.append(input);
      suggestions.append(label, document.createElement("br"));
    }
    suggestions.hidden = false;
  } finally {
    bitmap.close();
    await labelWorker?.terminate();
    await recognizer?.dispose();
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector("button");
  button.disabled = true;
  document.querySelector("#suggestions").hidden = true;
  report.textContent = "Running current OCR…";
  try {
    const file = document.querySelector("#sheet").files[0];
    const fields = JSON.parse(await document.querySelector("#manifest").files[0].text());
    await compare(file, fields);
  } catch (error) {
    report.textContent += "\nBenchmark stopped: " + error.message;
  } finally {
    button.disabled = false;
  }
});
