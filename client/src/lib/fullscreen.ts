type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => void;
};

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
};

export function fullscreenElement(): Element | null {
  const doc = document as FullscreenDoc;
  return document.fullscreenElement || doc.webkitFullscreenElement || null;
}

export function canFullscreen(): boolean {
  const el = document.documentElement as FullscreenEl;
  return typeof el.requestFullscreen === "function" || typeof el.webkitRequestFullscreen === "function";
}

export function enterFullscreen(): void {
  const el = document.documentElement as FullscreenEl;
  try {
    if (typeof el.requestFullscreen === "function") void el.requestFullscreen().catch(() => {});
    else el.webkitRequestFullscreen?.();
  } catch {
    /* the browser refused, usually because this was not a click */
  }
}

export function exitFullscreen(): void {
  const doc = document as FullscreenDoc;
  try {
    if (typeof document.exitFullscreen === "function") void document.exitFullscreen().catch(() => {});
    else doc.webkitExitFullscreen?.();
  } catch {
    /* already back in the window */
  }
}
