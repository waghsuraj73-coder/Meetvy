import {ChangeEvent, useCallback, useEffect, useRef, useState} from 'react';
import jsQR from 'jsqr';
import {
  CameraOff,
  Check,
  Copy,
  ExternalLink,
  ImagePlus,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  SharedProfileData,
  decodeProfileFromHash,
} from '../utils/profileStorage';

interface QRScannerModalProps {
  onClose: () => void;
  onScanProfile: (profile: SharedProfileData) => void;
}

function getSafeWebUrl(value: string): string | null {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

export function QRScannerModal({onClose, onScanProfile}: QRScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const handledRef = useRef(false);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [rawResult, setRawResult] = useState<string | null>(null);
  const [copiedResult, setCopiedResult] = useState(false);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const handleDecoded = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text || handledRef.current) {
        return;
      }

      // Check if it contains a Meetvy #p=... profile payload
      const hashIndex = text.indexOf('#p=');
      if (hashIndex !== -1) {
        const decodedProfile = decodeProfileFromHash(text.slice(hashIndex));
        if (decodedProfile) {
          handledRef.current = true;
          stopCamera();
          onScanProfile(decodedProfile);
          return;
        }
      }

      handledRef.current = true;
      stopCamera();
      setRawResult(text);
    },
    [onScanProfile, stopCamera]
  );

  const startCamera = useCallback(async () => {
    handledRef.current = false;
    setRawResult(null);
    setCameraError(null);
    setImageError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraError(
        'Camera scanning is not supported here. Upload a QR photo instead.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: {ideal: 'environment'},
        },
        audio: false,
      });

      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stopCamera();
        return;
      }

      video.srcObject = stream;
      await video.play();

      let lastDecode = 0;
      const tick = (now: number) => {
        if (handledRef.current || !streamRef.current) {
          return;
        }
        if (now - lastDecode >= 120) {
          lastDecode = now;
          const v = videoRef.current;
          const c = canvasRef.current;
          if (v && c && v.readyState >= 2 && v.videoWidth > 0) {
            const scale = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));
            const w = Math.max(1, Math.round(v.videoWidth * scale));
            const h = Math.max(1, Math.round(v.videoHeight * scale));
            c.width = w;
            c.height = h;
            const ctx = c.getContext('2d', {willReadFrequently: true});
            if (ctx) {
              ctx.drawImage(v, 0, 0, w, h);
              const imgData = ctx.getImageData(0, 0, w, h);
              const code = jsQR(imgData.data, w, h, {
                inversionAttempts: 'attemptBoth',
              });
              if (code && code.data) {
                handleDecoded(code.data);
                return;
              }
            }
          }
        }
        rafRef.current = window.requestAnimationFrame(tick);
      };

      rafRef.current = window.requestAnimationFrame(tick);
    } catch {
      setCameraError(
        'Camera access is blocked or unavailable. Allow camera permission or upload a QR image below.'
      );
    }
  }, [handleDecoded, stopCamera]);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  useEffect(() => {
    if (!copiedResult) {
      return;
    }
    const timer = window.setTimeout(() => setCopiedResult(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedResult]);

  const handleImagePick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setImageError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = canvasRef.current;
        if (!c) {
          return;
        }
        const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d', {willReadFrequently: true});
        if (!ctx) {
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const code = jsQR(imgData.data, w, h, {
          inversionAttempts: 'attemptBoth',
        });
        if (code && code.data) {
          handleDecoded(code.data);
        } else {
          setImageError('No QR code found in that image. Try a clearer photo.');
        }
      };
      img.onerror = () => {
        setImageError('Could not read that image. Please try another photo.');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleCopyResult = async () => {
    if (!rawResult) {
      return;
    }
    try {
      await navigator.clipboard.writeText(rawResult);
      setCopiedResult(true);
    } catch {
      // Clipboard unavailable
    }
  };

  const safeHref = rawResult ? getSafeWebUrl(rawResult) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-title"
      onClick={() => {
        stopCamera();
        onClose();
      }}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl flex flex-col gap-4"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <h2
            id="qr-scanner-title"
            className="scan-get-label text-lg font-semibold tracking-tight"
          >
            Scan QR Code
          </h2>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close scanner"
            className="p-2 rounded-full text-slate-400 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-200 transition-colors shrink-0 min-w-[40px] min-h-[40px] inline-flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImagePick}
          className="hidden"
        />

        {rawResult ? (
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-1 pb-3 border-b border-purple-100">
              <span className="scan-get-label text-xs font-semibold">
                Scanned content
              </span>
              <p className="text-sm font-medium text-slate-800 break-all">
                {rawResult}
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              {safeHref ? (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="scan-get-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold min-h-[44px]"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Open link
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleCopyResult}
                  className="scan-get-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold min-h-[44px]"
                >
                  {copiedResult ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Copy text
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={startCamera}
                className="scan-get-btn-outline w-full rounded-xl min-h-[44px]"
              >
                <span className="scan-get-btn-outline-inner w-full inline-flex items-center justify-center gap-2 rounded-[10.5px] px-4 py-2.5 text-sm font-semibold min-h-[41px]">
                  <RotateCcw className="w-4 h-4 text-orange-500 shrink-0" aria-hidden="true" />
                  Scan again
                </span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {cameraError ? (
              <div className="rounded-xl bg-purple-50/70 px-4 py-8 flex flex-col items-center text-center gap-2.5">
                <CameraOff
                  className="w-7 h-7 text-purple-400"
                  aria-hidden="true"
                />
                <p className="text-sm text-slate-700 leading-relaxed">
                  {cameraError}
                </p>
              </div>
            ) : (
              <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-slate-950">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="w-full h-full object-cover"
                />
                {/* Minimal viewfinder corners matching Meetvy palette */}
                <div className="pointer-events-none absolute inset-7">
                  <span className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-orange-300 rounded-tl-lg" />
                  <span className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-purple-300 rounded-tr-lg" />
                  <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-purple-300 rounded-bl-lg" />
                  <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-orange-300 rounded-br-lg" />
                </div>
              </div>
            )}

            {imageError && (
              <p className="text-xs font-medium text-orange-600 text-center">
                {imageError}
              </p>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="scan-get-btn-outline w-full rounded-xl min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
            >
              <span className="scan-get-btn-outline-inner w-full inline-flex items-center justify-center gap-2 rounded-[10.5px] px-4 py-2.5 text-sm font-semibold min-h-[41px]">
                <ImagePlus className="w-4 h-4 text-orange-500 shrink-0" aria-hidden="true" />
                Scan from image
              </span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
