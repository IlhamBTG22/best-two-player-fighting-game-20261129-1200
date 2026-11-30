// Juice: hit sparks, block flashes, dust, screen shake and floating damage numbers.
// Particles are plain data updated per frame; the renderer draws them. A tiny seeded RNG
// keeps screenshot scenes reproducible.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class Effects {
  constructor(rng) {
    this.rng = rng;
    this.sparks = []; // {x,y,vx,vy,life,maxLife,size,color}
    this.rings = []; // {x,y,r,life,maxLife,color} — block flash rings
    this.texts = []; // {x,y,life,maxLife,text,color,size}
    this.shake = 0; // px of screen shake left
    this.shakeTime = 0;
  }

  burst(x, y, color, count, speed, size = 4) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const v = speed * (0.35 + this.rng() * 0.85);
      this.sparks.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 60,
        life: 0,
        maxLife: 14 + Math.floor(this.rng() * 14),
        size: size * (0.5 + this.rng()),
        color,
      });
    }
  }

  hitSparks(x, y, heavy) {
    this.burst(x, y, '#ffd94d', heavy ? 22 : 12, heavy ? 420 : 300, heavy ? 5 : 4);
    this.burst(x, y, '#fff6d8', heavy ? 10 : 6, 200, 3);
    this.burst(x, y, '#ff8a3c', heavy ? 8 : 4, 260, 4);
  }

  blockRing(x, y) {
    this.rings.push({ x, y, r: 8, life: 0, maxLife: 12, color: '#9fd8ff' });
    this.burst(x, y, '#9fd8ff', 6, 180, 3);
  }

  dust(x, y, count = 6) {
    this.burst(x, y, 'rgba(200,190,170,0.8)', count, 110, 5);
  }

  slamWave(x, y) {
    this.burst(x, y, '#ffb37a', 26, 380, 6);
    this.burst(x, y, '#8a7a63', 18, 240, 7);
    this.rings.push({ x, y, r: 10, life: 0, maxLife: 20, color: '#ffb37a' });
  }

  damageText(x, y, text, color = '#ffffff', size = 30) {
    this.texts.push({ x, y, life: 0, maxLife: 46, text, color, size });
  }

  addShake(px) {
    this.shake = Math.max(this.shake, px);
    this.shakeTime = 0;
  }

  update() {
    const step = (p, gravity) => {
      p.life += 1;
      p.x += p.vx / 60;
      p.y += p.vy / 60;
      p.vy += gravity;
      return p.life < p.maxLife;
    };
    this.sparks = this.sparks.filter((p) => step(p, 14));
    for (const ring of this.rings) { ring.life += 1; ring.r += 5; }
    this.rings = this.rings.filter((r) => r.life < r.maxLife);
    for (const t of this.texts) { t.life += 1; t.y -= 0.9; }
    this.texts = this.texts.filter((t) => t.life < t.maxLife);
    if (this.shake > 0) {
      this.shakeTime += 1;
      if (this.shakeTime > 10) this.shake = Math.max(0, this.shake - 2);
    }
  }

  /** Current shake offset for the camera. */
  offset() {
    if (this.shake <= 0) return { x: 0, y: 0 };
    return {
      x: (this.rng() - 0.5) * 2 * this.shake,
      y: (this.rng() - 0.5) * 2 * this.shake,
    };
  }

  draw(ctx) {
    for (const p of this.sparks) {
      const alpha = 1 - p.life / p.maxLife;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const ring of this.rings) {
      ctx.globalAlpha = (1 - ring.life / ring.maxLife) * 0.9;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const t of this.texts) {
      const alpha = t.life < 8 ? t.life / 8 : 1 - Math.max(0, (t.life - 30) / 16);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.font = `900 ${t.size}px "Arial Black", Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(10,10,20,0.85)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
}
