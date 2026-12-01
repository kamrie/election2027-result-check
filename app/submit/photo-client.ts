import { photosTooLarge, photoTypes } from "@/lib/submission-validation";

export async function compressPhoto(file: File) {
  if (!photoTypes.some((type) => type === file.type)) throw new Error("Choose a JPEG or PNG photo.");
  const { default: imageCompression } = await import("browser-image-compression");
  const compressed = await imageCompression(file, {
    maxSizeMB: 800_000 / 1024 ** 2,
    maxWidthOrHeight: 1800,
    fileType: "image/jpeg",
    initialQuality: 0.75,
    useWebWorker: false,
  });
  return new File([compressed], "result-sheet.jpg", { type: "image/jpeg" });
}

export function sendSubmission(form: FormData, onProgress: (percent: number) => void) {
  return new Promise<{ message: string; unitCode: string; duplicatePhoto: boolean }>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", "/api/submit");
    request.responseType = "json";
    request.timeout = 240_000;
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.floor(event.loaded * 100 / event.total));
    };
    request.upload.onload = () => onProgress(100);
    request.onload = () => {
      const response = request.response;
      if (request.status === 413) {
        reject(new Error(photosTooLarge));
      } else if (request.status === 201 && typeof response?.unitCode === "string" && typeof response?.message === "string" && typeof response?.duplicatePhoto === "boolean") {
        resolve(response);
      } else {
        reject(new Error(typeof response?.error === "string" ? response.error : "Could not submit the result. Try again."));
      }
    };
    request.onerror = request.ontimeout = () => reject(new Error("Could not upload the photos. Check your connection and try again."));
    request.send(form);
  });
}
