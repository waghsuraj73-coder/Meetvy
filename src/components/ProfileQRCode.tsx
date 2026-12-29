import {useEffect, useRef, useState} from 'react';
import QRCode from 'qrcode';
import {Download} from 'lucide-react';

interface ProfileQRCodeProps {
  value: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function paintMeetvyBadge(
  ctx: CanvasRenderingContext2D,
  qrSize: number
) {
  // Safe center badge footprint well inside Error Correction Level H (30% recovery)
  const badgeW = Math.round(qrSize * 0.28);
  const badgeH = Math.round(qrSize * 0.115);
  const bx = (qrSize - badgeW) / 2;
  const by = (qrSize - badgeH) / 2;

  ctx.save();
  // Pure white quiet halo around the centered Meetvy brand mark
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, bx - 4, by - 4, badgeW + 8, badgeH + 8, 12);
  ctx.fill();

  // Subtle hairline frame blending light orange & light purple
  const borderGrad = ctx.createLinearGradient(bx, by, bx + badgeW, by + badgeH);
  borderGrad.addColorStop(0, '#fdba74');
  borderGrad.addColorStop(1, '#c084fc');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, bx, by, badgeW, badgeH, 9);
  ctx.stroke();

  // Cursive Meetvy wordmark in theme gradient
  const fontSize = Math.round(badgeH * 0.68);
  ctx.font = `700 ${fontSize}px "Dancing Script", cursive`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const textGrad = ctx.createLinearGradient(
    bx + 8,
    by,
    bx + badgeW - 8,
    by
  );
  textGrad.addColorStop(0, '#f97316');
  textGrad.addColorStop(0.55, '#c084fc');
  textGrad.addColorStop(1, '#9333ea');
  ctx.fillStyle = textGrad;
  ctx.fillText('Meetvy', qrSize / 2, qrSize / 2 + 1);
  ctx.restore();
}

export function ProfileQRCode({value}: ProfileQRCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !value) {
      return;
    }

    let cancelled = false;
    setError(false);

    const qrSize = 360;

    const render = async () => {
      try {
        if (document.fonts && typeof document.fonts.load === 'function') {
          await document.fonts
            .load('700 28px "Dancing Script"')
            .catch(() => {});
        }
        if (cancelled) {
          return;
        }

        await QRCode.toCanvas(canvas, value, {
          width: qrSize,
          margin: 3,
          errorCorrectionLevel: 'H',
          color: {
            dark: '#3b0764',
            light: '#ffffff',
          },
        });

        if (cancelled) {
          return;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          paintMeetvyBadge(ctx, qrSize);
        }
      } catch {
        if (!cancelled) {
          setError(true);
        }
      }
    };

    render();

    return () => {
      cancelled = true;
    };
  }, [value]);

  const handleDownload = () => {
    const qrCanvas = canvasRef.current;
    if (!qrCanvas) {
      return;
    }
    try {
      // Export a clean branded PNG including the Meetvy caption beneath the QR
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = 420;
      exportCanvas.height = 480;
      const ectx = exportCanvas.getContext('2d');
      if (!ectx) {
        return;
      }

      ectx.fillStyle = '#ffffff';
      ectx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
      ectx.drawImage(qrCanvas, 30, 26, 360, 360);

      ectx.font = '700 34px "Dancing Script", cursive';
      ectx.textAlign = 'center';
      ectx.textBaseline = 'middle';
      const brandGrad = ectx.createLinearGradient(140, 0, 280, 0);
      brandGrad.addColorStop(0, '#fb923c');
      brandGrad.addColorStop(0.55, '#c084fc');
      brandGrad.addColorStop(1, '#9333ea');
      ectx.fillStyle = brandGrad;
      ectx.fillText('Meetvy', 210, 424);

      ectx.font = '500 13px "Plus Jakarta Sans", sans-serif';
      ectx.fillStyle = '#64748b';
      ectx.fillText('Scan to view this profile', 210, 456);

      const dataUrl = exportCanvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = 'meetvy-qr.png';
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // Download unsupported
    }
  };

  if (error) {
    return (
      <p className="text-sm text-orange-600">
        Your profile is too long for a single QR code. Try shortening a few details.
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3 pt-4">
      <div className="rounded-2xl bg-white p-3 border border-purple-100">
        <canvas
          ref={canvasRef}
          aria-label="Meetvy QR code for this profile"
          className="block w-[224px] h-[224px]"
        />
      </div>
      <p className="scan-get-label text-xs font-semibold tracking-tight">
        Scan with Meetvy to view this exact profile
      </p>
      <button
        type="button"
        onClick={handleDownload}
        className="scan-get-btn-outline rounded-xl whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
      >
        <span className="scan-get-btn-outline-inner inline-flex items-center justify-center gap-2 rounded-[10.5px] px-4 py-2 text-xs font-semibold min-h-[37px]">
          <Download className="w-3.5 h-3.5 text-orange-500 shrink-0" aria-hidden="true" />
          Download QR
        </span>
      </button>
    </div>
  );
}
