import { getLanguage } from "./i18n/core";
import { isPortraitPlan, type PortraitPlan } from "./portrait";

const origin = import.meta.env.VITE_PORTRAIT_API_ORIGIN?.trim().replace(
  /\/+$/,
  "",
);
export const portraitEndpoint = origin
  ? origin + "/api/portrait"
  : import.meta.env.DEV
    ? "/api/portrait"
    : "";

export class PortraitRequestError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function preparePortrait(file: File) {
  if (file.size > 25 * 1024 * 1024)
    throw new Error("照片超过 25 MB，请选择较小的版本。");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw new Error("无法读取照片，请选择 JPEG、PNG 或 WebP 格式。");
    });
    const longest = Math.max(img.naturalWidth, img.naturalHeight);
    if (!longest || img.naturalWidth * img.naturalHeight > 70_000_000)
      throw new Error("照片分辨率过大或无效，请缩小后重试。");
    const factor = Math.min(1, 1440 / longest);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * factor));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * factor));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("浏览器无法处理照片。");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/jpeg", 0.78);
    if (!data.startsWith("data:image/jpeg;base64,") || data.length > 2_450_000)
      throw new Error("照片处理失败，请缩小后重试。");
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function request(path: string, data: unknown, signal: AbortSignal) {
  const res = await fetch(portraitEndpoint + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept-Language": getLanguage(),
    },
    body: JSON.stringify(data),
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  const result = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new PortraitRequestError(
      typeof result?.error === "string"
        ? result.error
        : "服务暂时不可用，请稍后重试。",
      res.status,
    );
  return result;
}

export async function requestPlan(
  photo: string,
  device: "phone" | "camera",
  equipment: string,
  signal: AbortSignal,
): Promise<{ plan: PortraitPlan; ticket: string }> {
  const data = await request(
    "/plan",
    { photo, device, equipment, language: getLanguage() },
    signal,
  );
  if (!isPortraitPlan(data?.plan) || typeof data.ticket !== "string")
    throw new Error("拍摄方案不完整，请重新生成。");
  return { plan: data.plan, ticket: data.ticket };
}

export async function requestReference(
  ticket: string,
  signal: AbortSignal,
): Promise<string> {
  const data = await request("/reference", { ticket }, signal);
  if (
    typeof data?.image !== "string" ||
    !data.image.startsWith("data:image/jpeg;base64,/9j/")
  )
    throw new Error("参考成片格式无效，请重试。");
  return data.image;
}
