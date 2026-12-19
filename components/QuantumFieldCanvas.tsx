"use client";

import { useEffect, useRef } from "react";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  hue: number;
};

export function QuantumFieldCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    let frame = 0;
    let raf = 0;
    let width = 0;
    let height = 0;
    const pointer = { x: 0.5, y: 0.38 };
    const particles: Particle[] = [];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointer = (event: PointerEvent) => {
      pointer.x = event.clientX / Math.max(width, 1);
      pointer.y = event.clientY / Math.max(height, 1);
    };

    const spawn = () => {
      if (particles.length > 90) {
        return;
      }
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        life: 80 + Math.random() * 140,
        hue: Math.random() > 0.82 ? 46 : Math.random() > 0.5 ? 186 : 268,
      });
    };

    const drawGrid = (t: number) => {
      const horizon = height * 0.42;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, horizon, width, height - horizon);
      ctx.clip();
      ctx.strokeStyle = "rgba(0, 240, 255, 0.28)";
      ctx.lineWidth = 1;
      const vanishX = width * (0.5 + (pointer.x - 0.5) * 0.08);
      for (let i = -18; i <= 18; i += 1) {
        const x = vanishX + i * (width / 14);
        ctx.beginPath();
        ctx.moveTo(vanishX, horizon);
        ctx.lineTo(x, height + 40);
        ctx.stroke();
      }
      for (let i = 0; i < 18; i += 1) {
        const z = ((i / 18 + t * 0.04) % 1) ** 1.65;
        const y = horizon + z * (height - horizon);
        ctx.globalAlpha = 0.16 + z * 0.38;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    };

    const drawWaves = (t: number) => {
      const layers = [
        { amp: 34, freq: 0.012, speed: 1.1, color: "rgba(0,240,255,0.78)", y: height * 0.34 },
        { amp: 24, freq: 0.018, speed: -0.8, color: "rgba(155,92,255,0.62)", y: height * 0.38 },
        { amp: 16, freq: 0.01, speed: 0.55, color: "rgba(255,209,102,0.42)", y: height * 0.31 },
      ];
      for (const layer of layers) {
        ctx.beginPath();
        for (let x = 0; x <= width; x += 6) {
          const n =
            Math.sin(x * layer.freq + t * layer.speed) * layer.amp +
            Math.sin(x * layer.freq * 2.3 - t * 0.7) * layer.amp * 0.35;
          const mouse = Math.exp(-((x / width - pointer.x) ** 2) * 18) * (pointer.y - 0.4) * 40;
          const y = layer.y + n + mouse;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    };

    const draw = () => {
      frame += 1;
      const t = frame / 60;
      ctx.clearRect(0, 0, width, height);
      const gradient = ctx.createRadialGradient(
        width * pointer.x,
        height * pointer.y,
        20,
        width * 0.5,
        height * 0.3,
        Math.max(width, height) * 0.7,
      );
      gradient.addColorStop(0, "rgba(0, 240, 255, 0.16)");
      gradient.addColorStop(0.45, "rgba(155, 92, 255, 0.10)");
      gradient.addColorStop(1, "rgba(3, 5, 10, 0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      drawGrid(reduced ? 0 : t);
      drawWaves(reduced ? 0.2 : t);

      if (!reduced) {
        if (frame % 3 === 0) spawn();
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.x += p.vx + Math.sin(t + p.y * 0.01) * 0.15;
          p.y += p.vy;
          p.life -= 1;
          if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
          }
          ctx.fillStyle = `hsla(${p.hue}, 100%, 70%, ${Math.min(0.95, p.life / 70)})`;
          ctx.fillRect(p.x, p.y, 2.1, 2.1);
        }
      }

      raf = window.requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointer);
    raf = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
