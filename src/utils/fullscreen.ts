export function enterFullScreen(): void {
  if (typeof document === 'undefined') {
    return;
  }

  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
  };
  const root = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: (options?: FullscreenOptions) => Promise<void> | void;
  };

  if (!document.fullscreenElement && !doc.webkitFullscreenElement) {
    try {
      if (typeof root.requestFullscreen === 'function') {
        const result = root.requestFullscreen({navigationUI: 'hide'});
        if (result && typeof result.catch === 'function') {
          result.catch(() => {});
        }
      } else if (typeof root.webkitRequestFullscreen === 'function') {
        root.webkitRequestFullscreen();
      }
    } catch {
      // Blocked by browser policy (e.g., regular iPhone Safari tab or iframe)
    }
  }

  // Gently encourage mobile Safari / Android browsers to hide address bar chrome
  try {
    if (window.scrollY === 0) {
      window.scrollTo({top: 1, behavior: 'auto'});
    }
  } catch {
    // Ignore unsupported scroll options
  }
}

export function isFullScreenActive(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
  };
  return Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
}
