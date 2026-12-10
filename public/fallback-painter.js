import { createLocalDemo } from './local-demo.js';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function palette(pm) {
  if (pm < 45) return ['#76918f', '#c8cbc2', '#e4ddd0'];
  if (pm < 95) return ['#716d68', '#a08e7d', '#d0b992'];
  return ['#4f3a2d', '#806043', '#ad7846'];
}

export class FallbackPainter {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.data = createLocalDemo();
    this.pointer = [0.5, 0.5];
    this.pulse = 0;
    this.time = 0;
    this.last = 0;
  }

  setData(data) {
    this.data = data;
  }

  setPointer(x, y) {
    this.pointer = [x, y];
  }

  pulseAt(x, y) {
    this.pointer = [x, y];
    this.pulse = 1;
  }

  resize() {
    const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    const width = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
    const height = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.last = 0;
    }
  }

  frame(timestamp) {
    this.resize();
    if (timestamp - this.last < 32) return;
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;
    const dt = this.last ? Math.min(0.1, (timestamp - this.last) / 1000) : 0.032;
    this.last = timestamp;
    this.time += dt;
    this.pulse *= Math.exp(-dt * 1.9);

    const pm = clamp(Number(this.data.meanPm25) || 0, 0, 260);
    const [dark, mid, light] = palette(pm);
    ctx.fillStyle = `rgba(15, 18, 16, ${this.last ? 0.038 : 1})`;
    ctx.fillRect(0, 0, width, height);

    const horizon = ctx.createLinearGradient(0, 0, 0, height);
    horizon.addColorStop(0, dark);
    horizon.addColorStop(0.55, mid);
    horizon.addColorStop(1, light);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.035;
    ctx.fillStyle = horizon;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    const aspect = width / height;
    for (let index = 0; index < this.data.stations.length; index += 1) {
      const station = this.data.stations[index];
      const xNorm = clamp((station.lon - 73) / 62, 0, 1);
      const yNorm = 1 - clamp((station.lat - 18) / 36, 0, 1);
      const x = (0.065 + Math.pow(xNorm, 0.72) * 0.87) * width
        + Math.sin(this.time * 0.045 + index) * width * 0.008;
      const y = (0.065 + yNorm * 0.87) * height
        + Math.cos(this.time * 0.032 + index) * height * 0.012;
      const intensity = clamp(station.pm25 / 180, 0.08, 1);
      const radius = (0.045 + intensity * 0.13) * Math.min(width / aspect, height);
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, `rgba(226, 196, 145, ${0.05 + intensity * 0.09})`);
      gradient.addColorStop(0.34, `rgba(176, 151, 118, ${0.04 + intensity * 0.055})`);
      gradient.addColorStop(1, 'rgba(80, 90, 86, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    const px = this.pointer[0] * width;
    const py = (1 - this.pointer[1]) * height;
    const breath = (0.025 + this.pulse * 0.08) * Math.min(width, height);
    const pointerCloud = ctx.createRadialGradient(px, py, 0, px, py, breath);
    pointerCloud.addColorStop(0, 'rgba(235, 228, 211, 0.12)');
    pointerCloud.addColorStop(1, 'rgba(235, 228, 211, 0)');
    ctx.fillStyle = pointerCloud;
    ctx.fillRect(px - breath, py - breath, breath * 2, breath * 2);
  }
}
