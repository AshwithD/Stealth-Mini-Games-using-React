import { CANVAS, COLORS } from './constants';

export function clearCanvas(ctx: CanvasRenderingContext2D, color: string = COLORS.BG): void {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, CANVAS, CANVAS);
}

export function traceRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  fill?: string,
  stroke?: string,
  lineWidth = 2
): void {
  if (w <= 0 || h <= 0) return;
  traceRoundRect(ctx, x, y, w, h, radius);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function drawBevelRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  fill: string,
  options: { highlight?: string; shadow?: string } = {}
): void {
  if (w <= 0 || h <= 0) return;
  const { highlight = 'rgba(255,255,255,0.18)', shadow = 'rgba(0,0,0,0.22)' } = options;
  drawRoundRect(ctx, x, y, w, h, radius, fill);
  ctx.save();
  traceRoundRect(ctx, x, y, w, h, radius);
  ctx.clip();
  // Top highlight band
  ctx.fillStyle = highlight;
  ctx.fillRect(x, y, w, Math.max(2, Math.min(4, h * 0.16)));
  // Bottom shadow band
  ctx.fillStyle = shadow;
  ctx.fillRect(x, y + h - Math.max(2, Math.min(4, h * 0.16)), w, Math.max(2, Math.min(4, h * 0.16)));
  ctx.restore();
}

export function drawCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string
): void {
  if (radius <= 0) return;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawDotRow(
  ctx: CanvasRenderingContext2D,
  count: number,
  filled: number,
  cx: number,
  cy: number,
  radius: number,
  gap: number,
  onColor: string = COLORS.RED,
  offColor = '#464a54'
): void {
  const total = count * (2 * radius) + (count - 1) * gap;
  let x = cx - total / 2 + radius;
  for (let i = 0; i < count; i++) {
    const isOn = i < filled;
    if (isOn) {
      drawCircle(ctx, x, cy, radius + 2, 'rgba(0,0,0,0.35)');
      drawCircle(ctx, x, cy, radius, onColor);
      drawCircle(ctx, x - radius * 0.25, cy - radius * 0.25, radius * 0.35, 'rgba(255,255,255,0.38)');
    } else {
      drawCircle(ctx, x, cy, radius, offColor);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, cy, radius - 0.75, 0, Math.PI * 2);
      ctx.stroke();
    }
    x += 2 * radius + gap;
  }
}

export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  options: {
    bold?: boolean;
    align?: CanvasTextAlign;
    baseline?: CanvasTextBaseline;
    maxWidth?: number;
    shadow?: boolean;
  } = {}
): void {
  const { bold = false, align = 'left', baseline = 'top', maxWidth, shadow = false } = options;
  ctx.save();
  ctx.font = `${bold ? '700' : '500'} ${size}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (shadow) {
    ctx.strokeStyle = 'rgba(12, 14, 20, 0.85)';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    if (maxWidth !== undefined) {
      ctx.strokeText(text, x, y, maxWidth);
    } else {
      ctx.strokeText(text, x, y);
    }
  }
  ctx.fillStyle = color;
  if (maxWidth !== undefined) {
    ctx.fillText(text, x, y, maxWidth);
  } else {
    ctx.fillText(text, x, y);
  }
  ctx.restore();
}
