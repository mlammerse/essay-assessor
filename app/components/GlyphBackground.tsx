"use client";

import { useEffect, useRef } from "react";

// Symbols that read as "education / learning / critical thinking": maths,
// letters, punctuation of inquiry, and a couple of pictographs.
const GLYPHS = [
  "∑", "π", "√", "∞", "∴", "÷", "≈", "Δ", "θ", "λ",
  "?", "!", "A", "B", "x²", "✎", "✓", "“ ”", "Why?", "How?",
  "①", "②", "③", "💡", "📚", "+", "=", "%",
];

type Particle = {
  x: number;
  y: number;
  size: number;
  speed: number;
  drift: number;
  phase: number;
  glyph: string;
  opacity: number;
  accent: boolean;
};

export default function GlyphBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles: Particle[] = [];
    let raf = 0;

    const INDIGO = "109, 94, 252";
    const CORAL = "255, 122, 89";

    function makeParticle(seedY?: number): Particle {
      const size = 14 + Math.random() * 30;
      const accent = Math.random() < 0.16;
      return {
        x: Math.random() * width,
        y: seedY ?? height + Math.random() * height,
        size,
        speed: 0.15 + Math.random() * 0.45,
        drift: 0.3 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        glyph: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        opacity: 0.06 + Math.random() * 0.16,
        accent,
      };
    }

    function resize() {
      width = canvas!.clientWidth;
      height = canvas!.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = Math.floor(width * dpr);
      canvas!.height = Math.floor(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Density scales with area, capped for performance.
      const count = Math.min(70, Math.floor((width * height) / 22000));
      particles = Array.from({ length: count }, () =>
        makeParticle(Math.random() * height)
      );
    }

    function draw() {
      ctx!.clearRect(0, 0, width, height);
      ctx!.textAlign = "center";
      ctx!.textBaseline = "middle";

      for (const p of particles) {
        p.y -= p.speed;
        p.phase += 0.01;
        const x = p.x + Math.sin(p.phase) * p.drift * 8;

        if (p.y < -40) {
          Object.assign(p, makeParticle(height + 40));
        }

        const colour = p.accent ? CORAL : INDIGO;
        ctx!.font = `600 ${p.size}px "Georgia", "Times New Roman", serif`;
        ctx!.fillStyle = `rgba(${colour}, ${p.opacity})`;
        ctx!.fillText(p.glyph, x, p.y);
      }

      raf = requestAnimationFrame(draw);
    }

    resize();

    if (reduceMotion) {
      // Single static frame — no animation loop.
      draw();
      cancelAnimationFrame(raf);
    } else {
      draw();
    }

    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="glyph-bg" aria-hidden="true" />;
}
