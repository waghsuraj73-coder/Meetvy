import {useEffect, useRef} from 'react';

interface DotRevealOverlayProps {
  onComplete: () => void;
}

const DURATION_MS = 6000;
const VISIBLE_WAVES = 5;

function clamp(v: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, v));
}

function buildUniformDotPattern(
  ctx: CanvasRenderingContext2D,
  pw: number,
  ph: number,
  dpr: number
): CanvasPattern | null {
  // Single uniform integer physical-pixel square cell targeting ~100,000 dots
  // Guarantees exact equal spacing horizontally and vertically across all 4 corners
  const idealCell = Math.sqrt((pw * ph) / 100000);
  const cell = Math.max(4, Math.round(idealCell));
  const radius = cell * 0.34;

  const tile = document.createElement('canvas');
  tile.width = cell;
  tile.height = cell;
  const tctx = tile.getContext('2d');
  if (!tctx) {
    return null;
  }

  tctx.clearRect(0, 0, cell, cell);
  tctx.fillStyle = '#ffffff';
  tctx.beginPath();
  tctx.arc(cell / 2, cell / 2, radius, 0, Math.PI * 2);
  tctx.fill();

  const pattern = ctx.createPattern(tile, 'repeat');
  if (pattern && dpr !== 1 && typeof DOMMatrix !== 'undefined') {
    pattern.setTransform(new DOMMatrix().scale(1 / dpr, 1 / dpr));
  }
  return pattern;
}

export function DotRevealOverlay({onComplete}: DotRevealOverlayProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const captionRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const overlay = overlayRef.current;
    const canvas = canvasRef.current;
    if (!overlay || !canvas) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      onCompleteRef.current();
      return;
    }

    const waveCanvas = document.createElement('canvas');
    const waveCtx = waveCanvas.getContext('2d');
    if (!waveCtx) {
      onCompleteRef.current();
      return;
    }

    const maskCanvas = document.createElement('canvas');
    const maskCtx = maskCanvas.getContext('2d');
    if (!maskCtx) {
      onCompleteRef.current();
      return;
    }

    let rafId = 0;
    let width = 1;
    let height = 1;
    let dpr = 1;
    let ww = 1;
    let wh = 1;
    let waveImg: ImageData;
    let sin1: Float32Array;
    let sin2: Float32Array;
    let dotPattern: CanvasPattern | null = null;
    let lightGrad: CanvasGradient;
    let darkGrad: CanvasGradient;

    const resize = () => {
      const rect = overlay.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width || window.innerWidth));
      height = Math.max(1, Math.round(rect.height || window.innerHeight));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      const pw = Math.round(width * dpr);
      const ph = Math.round(height * dpr);
      canvas.width = pw;
      canvas.height = ph;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Wave field runs smoothly at ~1/4 scale (bilinear-upscaled for silky water curves & zero jank)
      ww = Math.max(64, Math.min(260, Math.round(width * 0.22)));
      wh = Math.max(64, Math.min(260, Math.round(height * 0.22)));
      waveCanvas.width = ww;
      waveCanvas.height = wh;
      maskCanvas.width = ww;
      maskCanvas.height = wh;
      waveImg = maskCtx.createImageData(ww, wh);
      sin1 = new Float32Array(ww);
      sin2 = new Float32Array(ww);

      dotPattern = buildUniformDotPattern(ctx, pw, ph, dpr);

      // Soft light theme colors in the calm water troughs
      lightGrad = ctx.createLinearGradient(0, 0, width, height);
      lightGrad.addColorStop(0.0, '#ffe8cc'); // soft pale orange
      lightGrad.addColorStop(0.45, '#fceeff'); // whisper blush-lavender
      lightGrad.addColorStop(1.0, '#e9d5ff'); // light purple

      // Deepest darkest theme colors along each curved water wave crest
      darkGrad = waveCtx.createLinearGradient(0, 0, ww, wh);
      darkGrad.addColorStop(0.0, '#9a3412'); // darkest deep orange
      darkGrad.addColorStop(0.32, '#ea580c'); // rich orange
      darkGrad.addColorStop(0.68, '#7e22ce'); // rich deep purple
      darkGrad.addColorStop(1.0, '#3b0764'); // darkest royal purple
    };

    resize();
    window.addEventListener('resize', resize);

    const startTime = performance.now();

    const finish = () => {
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current();
      }
    };

    const drawWaterWaves = (tSec: number) => {
      waveCtx.globalCompositeOperation = 'source-over';
      waveCtx.clearRect(0, 0, ww, wh);
      waveCtx.fillStyle = darkGrad;
      waveCtx.fillRect(0, 0, ww, wh);

      const data = waveImg.data;
      const xFreq1 = (Math.PI * 2 * 1.45) / ww;
      const xFreq2 = (Math.PI * 2 * 2.65) / ww;
      const yWaveFreq = (Math.PI * 2 * VISIBLE_WAVES) / wh;

      const driftX1 = tSec * 1.15;
      const driftX2 = -tSec * 0.78;
      const travelY = -tSec * 3.1;

      for (let x = 0; x < ww; x++) {
        sin1[x] = Math.sin(x * xFreq1 + driftX1) * 0.85;
        sin2[x] = Math.sin(x * xFreq2 + driftX2) * 0.42;
      }

      for (let y = 0; y < wh; y++) {
        const yBase = y * yWaveFreq + travelY;
        const rowOff = y * ww * 4;
        for (let x = 0; x < ww; x++) {
          const w1 = Math.sin(yBase + sin1[x] + sin2[x]);
          const w2 = Math.sin(yBase * 0.55 - sin1[x] * 0.8 + tSec * 0.9);
          const combined = (w1 * 0.74 + w2 * 0.26) * 0.5 + 0.5;
          const intensity = Math.pow(clamp(combined), 1.65);
          const idx = rowOff + x * 4;
          data[idx] = 255;
          data[idx + 1] = 255;
          data[idx + 2] = 255;
          data[idx + 3] = Math.round(intensity * 255);
        }
      }

      maskCtx.putImageData(waveImg, 0, 0);
      waveCtx.globalCompositeOperation = 'destination-in';
      waveCtx.drawImage(maskCanvas, 0, 0);
    };

    const drawFrame = (now: number) => {
      const elapsed = now - startTime;
      const tSec = elapsed / 1000;
      const progress = clamp(elapsed / DURATION_MS);

      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, width, height);

      // Phase 1 (0 -> 0.4s): semi-transparent frosted screen (background softly visible, unreadable)
      // Phase 2 (0.4s -> 0.85s): uniform 100,000 dots fade in edge-to-edge across all 4 corners
      // Phase 3 (0.4s -> 5.5s): 5-6 slow flowing water waves sweep across the dots
      // Phase 4 (5.5s -> 6.0s): smooth fade-out
      const fadeOut =
        elapsed > DURATION_MS - 500
          ? clamp((DURATION_MS - elapsed) / 500)
          : 1;

      if (captionRef.current) {
        const capIn = clamp((elapsed - 200) / 380);
        captionRef.current.style.opacity = String(capIn * fadeOut);
      }

      if (elapsed >= 400 && dotPattern) {
        const fadeIn = clamp((elapsed - 400) / 450);
        const easedIn = 1 - Math.pow(1 - fadeIn, 2.2);
        canvas.style.opacity = String(easedIn * fadeOut);

        // Soft light pastel dots where water trough is
        ctx.fillStyle = lightGrad;
        ctx.fillRect(0, 0, width, height);

        // Multiple curved moving darkest orange/purple water wave crests
        drawWaterWaves(tSec);
        ctx.drawImage(waveCanvas, 0, 0, width, height);

        // Clip cleanly through the exact uniform 100,000 dot pattern
        ctx.globalCompositeOperation = 'destination-in';
        ctx.fillStyle = dotPattern;
        ctx.fillRect(0, 0, width, height);
      } else {
        canvas.style.opacity = '0';
      }

      if (progress < 1) {
        rafId = window.requestAnimationFrame(drawFrame);
      } else {
        finish();
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      ref={overlayRef}
      className="dot-reveal-backdrop fixed inset-0 z-50 w-full h-full flex items-center justify-center cursor-pointer overflow-hidden"
      role="status"
      aria-label="Creating your QR"
      onClick={onComplete}
    >
      <canvas ref={canvasRef} className="absolute inset-0 block w-full h-full" />
      <div
        ref={captionRef}
        className="dot-reveal-caption relative z-10 flex items-center justify-center text-center pointer-events-none select-none"
      >
        <p className="dot-reveal-title text-2xl sm:text-3xl font-semibold tracking-tight">
          Creating your QR
        </p>
      </div>
    </div>
  );
}
