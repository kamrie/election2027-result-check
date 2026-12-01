# TallyVote handwriting OCR evaluation

The standalone benchmark serves the same browser OCR code as the Submit page, then tries quantized TrOCR on eligible party cells that Tesseract left empty. It has no application routes, database access or submission controls. Its suggestions can be edited on the benchmark page. The production OCR, review checkbox and form are unchanged.

## Run locally

From the project directory, run `node scripts/handwriting-ocr/serve.mjs` and open `http://127.0.0.1:3277`. Choose the original sheet and a JSON manifest. The benchmark downloads runtime and model artifacts on demand. It runs inference on the selected image locally in the browser. The TrOCR library and weights are outside the Next.js application bundle.

If the browser cannot fetch the model, the benchmark also recognizes a local cache at `data/ocr-benchmark/model/`. Use the linked model at revision `02bea33` and preserve its file structure. Cache `config.json`, `generation_config.json`, `preprocessor_config.json`, `tokenizer_config.json`, `tokenizer.json`, and the quantized encoder and merged decoder under `onnx/`. Use complete files only. The `data/` directory is ignored by Git.

Include every scored field in the manifest so missing values count against both methods. Use the printed abbreviations for party keys and the exact keys `accredited`, `valid`, or `rejected` for vote totals. In the original photo's pixel coordinates, review the row and record rectangles as `[left, top, width, height]`. Crop inside all four boundaries of the cell. Keep the label and score coordinates absent for uncertain rows, skewed rows or totals. Example format:

```json
[
  {"key":"APC","expected":"27","labelBox":[142,174,110,49],"scoreBox":[840,165,130,70]},
  {"key":"valid","expected":"45"}
]
```

The two rectangles must share a vertical band and the score must lie to the right. The benchmark also checks that Tesseract can identify the printed party abbreviation in the label crop. TrOCR must return the same plain integer from both the original and contrast-enhanced score crops. This agreement filter is uncalibrated and two agreeing readings can still be wrong. Use verified crops without consulting TrOCR output or tuning thresholds on the test set.

The report counts correct, wrong and empty fields for each method on the same image. Save the JSON for each sheet, keeping synthetic and real forms separate. Report crop coverage separately because the prototype uses manually verified rectangles, while the live baseline receives the full photo. Vote totals currently come from the existing reader. The quantized encoder and merged decoder weigh about 64 MB together, before the tokenizer and runtime. Download size and peak mobile memory are separate measurements.

## Phone measurements

Use Android Chrome remote debugging with USB port forwarding (`adb reverse tcp:3277 tcp:3277`). On the phone open `http://localhost:3277`. Use a fresh browser session and caches for the cold run, then repeat with warm caches. Record device, Android and Chrome versions, model-load and recognition times, and peak renderer memory during the run using Android process tools. The benchmark exposes browser memory readings when supported. A null reading means measurement is unavailable. JavaScript heap alone misses native and WASM allocations.

[TrOCR ONNX model](https://huggingface.co/Xenova/trocr-small-handwritten)

## Local comparison report

Headless desktop Chrome processed two generated EC8A-style sheets with four party fields each and blue stylus-like digit paths. These are synthetic fixtures.

| Sheet | Current OCR correct / wrong / empty | Current OCR time | TrOCR prototype |
| --- | --- | --- | --- |
| A | 1 / 0 / 3 | 18.5 s | Model initialization failed during an artifact fetch |
| B | 1 / 0 / 3 | 2.0 s | No completed model run |

The current-reader timings include Tesseract setup. The first and second runs shared a browser profile. Model load time, model accuracy and low-end phone memory remain unmeasured. No verified real-world result sheet was available for this run. These results do not establish an improvement over the existing reader.
