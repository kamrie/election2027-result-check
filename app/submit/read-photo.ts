import type { Worker as OcrWorker, PSM as PageSegMode } from "tesseract.js";
import type { Party } from "@/lib/parties";
import { agreedRowScores, alignedPartyCells, extractSuggestions, focusedScore, inkCellCandidates, scoreCellCandidates, type ScoreField } from "./ocr-suggestions";

export type OcrDiagnostics = {
  mode: string;
  cellReads: string[];
  text: string;
  confidence: number;
  lines: {
    text: string;
    confidence: number;
    words: { text: string; confidence: number; x: number; y: number }[];
  }[];
};

async function prepareScanPhoto(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    // Keep OCR preparation independent of the smaller JPEG sent with a submission.
    const scale = Math.min(1, 3200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare scan image.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not prepare scan image.")), "image/jpeg", 0.86);
    });
  } finally {
    bitmap.close();
  }
}

async function scanImage(file: Blob, enhance = false) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare scan image.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    if (enhance) context.filter = "grayscale(100%) contrast(1.35)";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not prepare scan image.")), "image/png");
    });
    return { blob, width: canvas.width, height: canvas.height, canvas };
  } finally {
    bitmap.close();
  }
}

function removeBlueRules(pixels: ImageData) {
  const { data, width, height } = pixels;
  const visited = new Uint8Array(width * height);
  for (let start = 0; start < visited.length; start++) {
    if (visited[start] || data[start * 4] !== 0) continue;
    const component = [start];
    visited[start] = 1;
    let left = width, right = 0, top = height, bottom = 0;
    for (let index = 0; index < component.length; index++) {
      const point = component[index];
      const x = point % width;
      const y = Math.floor(point / width);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      for (let nextY = Math.max(0, y - 1); nextY <= Math.min(height - 1, y + 1); nextY++) {
        for (let nextX = Math.max(0, x - 1); nextX <= Math.min(width - 1, x + 1); nextX++) {
          const next = nextY * width + nextX;
          if (visited[next] || data[next * 4] !== 0) continue;
          visited[next] = 1;
          component.push(next);
        }
      }
    }
    const span = right - left + 1;
    // Only remove a long, thin rule cut by the crop edge. Keep the center
    // of the crop intact, including any digit connected to the rule.
    const thickness = bottom - top + 1;
    const atSide = left === 0 || right === width - 1;
    const atRowEdge = top === 0 || bottom === height - 1;
    const longRule = span >= width * 0.35 && thickness <= Math.min(8, span / 12);
    const clippedRule = atRowEdge && span >= 16 && thickness <= 2;
    if (!atSide || (!longRule && !clippedRule)) continue;
    for (const point of component) data.fill(255, point * 4, point * 4 + 3);
  }
}

function isolateInk(source: HTMLCanvasElement, area: { left: number; top: number; width: number; height: number }, dark = false, checkSides = false, removeRules = false) {
  const context = source.getContext("2d");
  if (!context || area.left + area.width > source.width || area.top + area.height > source.height) return;
  const pixels = context.getImageData(area.left, area.top, area.width, area.height);
  for (let offset = 0; offset < pixels.data.length; offset += 4) {
    const [red, green, blue] = pixels.data.subarray(offset, offset + 3);
    const inkPixel = dark ? red * 0.299 + green * 0.587 + blue * 0.114 < 120
      : red < 150 && blue - red > 22 && blue - green > 12;
    const shade = inkPixel ? 0 : 255;
    pixels.data[offset] = pixels.data[offset + 1] = pixels.data[offset + 2] = shade;
  }
  if (removeRules) removeBlueRules(pixels);
  let left = pixels.width, right = 0, top = pixels.height, bottom = 0;
  let ink = 0;
  for (let offset = 0; offset < pixels.data.length; offset += 4) {
    if (pixels.data[offset] !== 0) continue;
    const x = (offset / 4) % pixels.width;
    const y = Math.floor(offset / 4 / pixels.width);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
    ink++;
  }
  // Reject a mark that reaches either row boundary, where neighboring ink may intrude.
  if (ink < 12 || top === 0 || bottom >= pixels.height - 1 || (checkSides && (left === 0 || right >= pixels.width - 1))) return;
  const mask = document.createElement("canvas");
  mask.width = pixels.width;
  mask.height = pixels.height;
  mask.getContext("2d")?.putImageData(pixels, 0, 0);
  const output = document.createElement("canvas");
  const width = right - left + 1;
  const height = bottom - top + 1;
  output.width = width * 4 + 32;
  output.height = height * 4 + 32;
  const drawing = output.getContext("2d");
  if (!drawing) return;
  drawing.fillStyle = "white";
  drawing.fillRect(0, 0, output.width, output.height);
  drawing.drawImage(mask, left, top, width, height, 16, 16, width * 4, height * 4);
  return new Promise<Blob | null>((resolve) => output.toBlob(resolve, "image/png"));
}

export async function readPhoto(
  file: File, parties: Party[], signal: AbortSignal, onProgress: (progress: number) => void,
  onDiagnostics?: (diagnostics: OcrDiagnostics) => void,
) {
  const { createWorker, OEM, PSM } = await import("tesseract.js");
  signal.throwIfAborted();

  let worker: OcrWorker | undefined;
  let fail: (error: unknown) => void = () => {};
  const interrupted = new Promise<never>((_, reject) => { fail = reject; });
  const cancel = () => fail(signal.reason);
  signal.addEventListener("abort", cancel, { once: true });
  const timeout = window.setTimeout(() => fail(new Error("OCR timed out.")), 120_000);
  let finished = false;
  let secondPass = false;
  let readingCells = false;
  try {
    const starting = createWorker("eng", OEM.LSTM_ONLY, {
      logger: ({ status, progress }) => {
        if (!finished && !signal.aborted && !readingCells && status === "recognizing text") {
          onProgress(Math.max(0, Math.min(100, Math.floor(progress * 50) + (secondPass ? 50 : 0))));
        }
      },
      errorHandler: fail,
    }).then(async (started) => {
      if (finished || signal.aborted) {
        await started.terminate();
        throw new Error("Scan stopped.");
      }
      worker = started;
      return started;
    });

    const [activeWorker, prepared] = await Promise.race([Promise.all([starting, prepareScanPhoto(file)]), interrupted]);
    const image = await Promise.race([scanImage(prepared), interrupted]);
    async function recognize(picture: Blob, mode: PageSegMode, rectangle?: { left: number; top: number; width: number; height: number }) {
      await Promise.race([activeWorker.setParameters({ tessedit_pageseg_mode: mode }), interrupted]);
      const { data } = await Promise.race([
        activeWorker.recognize(picture, rectangle ? { rectangle } : {}, { blocks: true }),
        interrupted,
      ]);
      const lines = data.blocks?.flatMap((block) => block.paragraphs.flatMap((paragraph) => paragraph.lines)) ?? [];
      const conflicts = new Set<ScoreField>();
      const suggestions = rectangle ? new Map<ScoreField, string>() : extractSuggestions(lines, parties, conflicts);
      return { data, lines, suggestions, conflicts };
    }

    const cellReads: string[] = [];
    const first = await recognize(image.blob, PSM.SINGLE_BLOCK);
    const suggestions = new Map(first.suggestions);
    const conflicts = new Set(first.conflicts);
    let alternate: typeof first | undefined;
    let mode = "Single block";
    if (parties.some(({ id }) => !suggestions.has(id)) || !suggestions.has("accredited")
      || !suggestions.has("valid") || !suggestions.has("rejected")) {
      secondPass = true;
      onProgress(50);
      const enhanced = await Promise.race([scanImage(prepared, true), interrupted]);
      const retry = await recognize(enhanced.blob, PSM.AUTO);
      alternate = retry;
      mode += " + auto layout and enhanced contrast";
      for (const field of retry.conflicts) {
        suggestions.delete(field);
        conflicts.add(field);
      }
      for (const [field, value] of retry.suggestions) {
        if (conflicts.has(field)) continue;
        if (suggestions.has(field) && suggestions.get(field) !== value) {
          suggestions.delete(field);
          conflicts.add(field);
        } else {
          suggestions.set(field, value);
        }
      }
      const agreed = agreedRowScores(first.lines, retry.lines, parties);
      let addedAgreedScore = false;
      for (const [field, value] of agreed) {
        if (suggestions.has(field) || conflicts.has(field)) continue;
        suggestions.set(field, value);
        addedAgreedScore = true;
      }
      if (addedAgreedScore) mode += " + matching rows from both passes";

      const firstCandidates = scoreCellCandidates(first.lines, parties);
      const retryCandidates = scoreCellCandidates(retry.lines, parties);
      const focus = [
        ...retryCandidates.filter((cell) => firstCandidates.every((other) => other.id !== cell.id || other.value === cell.value)),
        ...firstCandidates.filter((cell) => retryCandidates.every((other) => other.id !== cell.id)),
      ].filter(({ id }) => !suggestions.has(id) && !conflicts.has(id)).slice(0, 6);
      for (const cell of focus) {
        const { rectangle } = cell;
        if (rectangle.left + rectangle.width > enhanced.width || rectangle.top + rectangle.height > enhanced.height) continue;
        const source = retryCandidates.includes(cell) ? enhanced : image;
        const focused = await recognize(source.blob, PSM.SINGLE_LINE, rectangle);
        if (focusedScore(focused.lines) === cell.value) suggestions.set(cell.id, cell.value);
      }
      if (focus.some(({ id }) => suggestions.has(id))) mode += " + confirmed score cells";
      readingCells = true;
      onProgress(95);
      const cells = [...inkCellCandidates(retry.lines, parties), ...inkCellCandidates(first.lines, parties)];
      const scannedAreas = new Set<string>();
      const recovered = new Map<(typeof cells)[number]["field"], string | null>();
      for (const { field, rectangle } of cells) {
        const key = JSON.stringify([field, rectangle]);
        if (suggestions.has(field) || conflicts.has(field) || scannedAreas.has(key)) continue;
        scannedAreas.add(key);
        const label = typeof field === "number" ? parties.find(({ id }) => id === field)?.abbreviation : field;
        const describe = (result: Awaited<ReturnType<typeof recognize>>) =>
          result.data.text.trim() + " (" + result.data.confidence + "/100)";
        const top = Math.max(0, rectangle.top - 2);
        const extended = { ...rectangle, top, height: rectangle.height + rectangle.top - top + 2 };
        const ink = await Promise.race([isolateInk(image.canvas, rectangle), interrupted])
          ?? await Promise.race([isolateInk(image.canvas, extended, false, true, true), interrupted]);
        const reads = ink ? [
          await recognize(ink, PSM.SINGLE_WORD),
          await recognize(ink, PSM.SINGLE_LINE),
        ] : [];
        const initial = reads.map(({ lines }) => focusedScore(lines));
        if (ink && !(initial[0] && initial[0] === initial[1])) {
          reads.push(await recognize(ink, PSM.RAW_LINE));
        }
        const accepted = reads.map(({ lines }) => focusedScore(lines)).filter((value) => value !== null);
        const verified = accepted.length >= 2 && accepted.every((value) => value === accepted[0])
          ? accepted[0]
          : null;
        if (onDiagnostics) cellReads.push(label + ": " + (reads.length ? reads.map(describe).join(" / ") : "no isolated ink"));
        if (verified !== null) {
          const existing = recovered.get(field);
          recovered.set(field, existing === undefined || existing === verified ? verified : null);
        }
      }
      for (const [field, value] of recovered) {
        if (value !== null) suggestions.set(field, value);
        else conflicts.add(field);
      }
      if ([...recovered.values()].some((value) => value !== null)) mode += " + isolated blue ink";

    }
    readingCells = true;
    onProgress(95);
    const firstCells = alignedPartyCells(first.lines, parties);
    const alternateCells = alternate ? alignedPartyCells(alternate.lines, parties) : [];
    // If both passes locate a row but disagree on its position, leave it for manual entry.
    const cells = firstCells.filter(({ field, rectangle }) => {
      const other = alternateCells.find((cell) => cell.field === field)?.rectangle;
      return !other || Math.abs(rectangle.top + rectangle.height / 2 - other.top - other.height / 2)
        < Math.min(rectangle.height, other.height) / 3;
    }).concat(alternateCells.filter(({ field }) => !firstCells.some((cell) => cell.field === field)));
    let recoveredTableScore = false;
    for (const { field, rectangle } of cells) {
      if (suggestions.has(field) || conflicts.has(field)) continue;
      const abbreviation = onDiagnostics ? parties.find(({ id }) => id === field)?.abbreviation : undefined;
      const ink = await Promise.race([isolateInk(image.canvas, rectangle, false, true), interrupted])
        ?? await Promise.race([isolateInk(image.canvas, rectangle, true, true), interrupted]);
      if (!ink) {
        if (onDiagnostics) cellReads.push(`Aligned cell ${abbreviation}: no isolated ink`);
        continue;
      }
      const word = focusedScore((await recognize(ink, PSM.SINGLE_WORD)).lines);
      const line = focusedScore((await recognize(ink, PSM.SINGLE_LINE)).lines);
      if (onDiagnostics) cellReads.push(`Aligned cell ${abbreviation}: ${word ?? "unclear"} / ${line ?? "unclear"}`);
      if (word !== null && word === line) {
        suggestions.set(field, word);
        recoveredTableScore = true;
      }
    }
    if (recoveredTableScore) mode += " + aligned score cells";
    onProgress(100);
    const { data, lines } = alternate && alternate.data.confidence > first.data.confidence ? alternate : first;
    onDiagnostics?.({
      mode,
      cellReads,
      text: data.text,
      confidence: data.confidence,
      lines: lines.map((line) => ({
        text: line.text,
        confidence: line.confidence,
        words: line.words.map((word) => ({
          text: word.text,
          confidence: word.confidence,
          x: word.bbox.x0,
          y: word.bbox.y0,
        })),
      })),
    });
    return suggestions;
  } finally {
    finished = true;
    window.clearTimeout(timeout);
    signal.removeEventListener("abort", cancel);
    await worker?.terminate().catch(() => {});
  }
}
