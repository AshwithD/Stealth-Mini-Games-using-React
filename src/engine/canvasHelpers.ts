import { CANVAS, COLORS } from './constants';

export function clearCanvas(ctx: CanvasRenderingContext2D, color: string = COLORS.BG): void {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, CANVAS, CANVAS);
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
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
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
    drawCircle(ctx, x, cy, radius, i < filled ? onColor : offColor);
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
  options: { bold?: boolean; align?: CanvasTextAlign; baseline?: CanvasTextBaseline; maxWidth?: number } = {}
): void {
  const { bold = false, align = 'left', baseline = 'top', maxWidth } = options;
  ctx.font = `${bold ? '700' : '500'} ${size}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (maxWidth !== undefined) {
    ctx.fillText(text, x, y, maxWidth);
  } else {
    ctx.fillText(text, x, y);
  }
}
