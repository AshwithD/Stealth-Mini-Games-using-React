export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

export interface FloatingPopup {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
  size: number;
}

export interface Ripple {
  active: boolean;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  startR: number;
  endR: number;
  color: string;
}

/**
 * Lightweight pre-allocated pool for particles, score popups, ripples,
 * and trauma-based screen shake so 60fps canvas games stay zero-GC.
 */
export class EffectsPool {
  private particles: Particle[];
  private popups: FloatingPopup[];
  private ripples: Ripple[];
  private pCursor = 0;
  private popCursor = 0;
  private ripCursor = 0;

  shakeTrauma = 0;
  private shakeSeed = 0;

  constructor(maxParticles = 96, maxPopups = 16, maxRipples = 12) {
    this.particles = Array.from({ length: maxParticles }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 3,
      color: '#ffffff',
      gravity: 0,
    }));
    this.popups = Array.from({ length: maxPopups }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -36,
      life: 0,
      maxLife: 0.65,
      text: '',
      color: '#ffffff',
      size: 16,
    }));
    this.ripples = Array.from({ length: maxRipples }, () => ({
      active: false,
      x: 0,
      y: 0,
      life: 0,
      maxLife: 0.4,
      startR: 6,
      endR: 36,
      color: '#ffffff',
    }));
  }

  clear(): void {
    for (const p of this.particles) p.active = false;
    for (const pop of this.popups) pop.active = false;
    for (const rip of this.ripples) rip.active = false;
    this.shakeTrauma = 0;
  }

  addShake(amount: number): void {
    this.shakeTrauma = Math.min(1, this.shakeTrauma + amount);
  }

  burst(
    x: number,
    y: number,
    color: string,
    count = 10,
    options: { speed?: number; size?: number; life?: number; gravity?: number } = {}
  ): void {
    const { speed = 95, size = 3.2, life = 0.42, gravity = 120 } = options;
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.pCursor];
      this.pCursor = (this.pCursor + 1) % this.particles.length;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = speed * (0.45 + Math.random() * 0.75);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd;
      p.life = life * (0.75 + Math.random() * 0.45);
      p.maxLife = p.life;
      p.size = size * (0.75 + Math.random() * 0.5);
      p.color = color;
      p.gravity = gravity;
    }
  }

  popup(x: number, y: number, text: string, color: string, size = 16, life = 0.65): void {
    const pop = this.popups[this.popCursor];
    this.popCursor = (this.popCursor + 1) % this.popups.length;
    pop.active = true;
    pop.x = x;
    pop.y = y;
    pop.vy = -34;
    pop.life = life;
    pop.maxLife = life;
    pop.text = text;
    pop.color = color;
    pop.size = size;
  }

  ripple(x: number, y: number, color: string, startR = 8, endR = 38, life = 0.35): void {
    const rip = this.ripples[this.ripCursor];
    this.ripCursor = (this.ripCursor + 1) % this.ripples.length;
    rip.active = true;
    rip.x = x;
    rip.y = y;
    rip.life = life;
    rip.maxLife = life;
    rip.startR = startR;
    rip.endR = endR;
    rip.color = color;
  }

  update(dt: number): void {
    if (this.shakeTrauma > 0) {
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.8);
      this.shakeSeed += dt * 55;
    }

    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (const pop of this.popups) {
      if (!pop.active) continue;
      pop.life -= dt;
      if (pop.life <= 0) {
        pop.active = false;
        continue;
      }
      pop.y += pop.vy * dt;
    }

    for (const rip of this.ripples) {
      if (!rip.active) continue;
      rip.life -= dt;
      if (rip.life <= 0) {
        rip.active = false;
      }
    }
  }

  getShakeOffset(): { x: number; y: number } {
    if (this.shakeTrauma <= 0.005) return { x: 0, y: 0 };
    const mag = this.shakeTrauma * this.shakeTrauma * 5.5;
    return {
      x: Math.sin(this.shakeSeed * 1.7) * mag,
      y: Math.cos(this.shakeSeed * 2.3) * mag,
    };
  }

  draw(ctx: CanvasRenderingContext2D): void {
    // Ripples
    for (const rip of this.ripples) {
      if (!rip.active) continue;
      const t = 1 - rip.life / rip.maxLife;
      const r = rip.startR + (rip.endR - rip.startR) * t;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t) * 0.75;
      ctx.strokeStyle = rip.color;
      ctx.lineWidth = 2.5 * (1 - t * 0.6);
      ctx.beginPath();
      ctx.arc(rip.x, rip.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      const r = Math.max(0.8, p.size * (0.4 + 0.6 * alpha));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating popups
    for (const pop of this.popups) {
      if (!pop.active) continue;
      const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${pop.size}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(16, 18, 24, 0.85)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }
}
