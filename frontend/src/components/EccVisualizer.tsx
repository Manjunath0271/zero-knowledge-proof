'use client';

import React, { useRef, useEffect, useState } from 'react';

export default function EccVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [animationStep, setAnimationStep] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = canvas.width;
    let height = canvas.height;

    // Resizing
    const resizeCanvas = () => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      width = canvas.width;
      height = canvas.height;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Weierstrass Curve coefficients (y^2 = x^3 - 3x + 5)
    // Scaled for canvas coordinates
    const a = -4;
    const b = 8;
    const scale = 30; // pixels per unit
    const centerX = () => width / 2;
    const centerY = () => height / 2;

    const toCanvasCoords = (x: number, y: number) => {
      return {
        x: centerX() + x * scale,
        y: centerY() - y * scale,
      };
    };

    let t = 0;
    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      t += 0.015;

      // 1. Draw grid / axes
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.08)';
      ctx.lineWidth = 1;
      const step = 20;
      for (let x = 0; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(99, 102, 241, 0.2)';
      ctx.lineWidth = 2;
      // X-Axis
      ctx.beginPath();
      ctx.moveTo(0, centerY());
      ctx.lineTo(width, centerY());
      ctx.stroke();
      // Y-Axis
      ctx.beginPath();
      ctx.moveTo(centerX(), 0);
      ctx.lineTo(centerX(), height);
      ctx.stroke();

      // 2. Plot Elliptic Curve: y^2 = x^3 + ax + b
      ctx.beginPath();
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 3.5;
      ctx.shadowBlur = 15;
      ctx.shadowColor = 'rgba(99, 102, 241, 0.5)';

      let first = true;
      // Weierstrass curve has x range starting from the real roots of x^3 + ax + b = 0
      // For x^3 - 4x + 8 = 0, root is around x = -2.63
      for (let cx = -2.63; cx < 6; cx += 0.02) {
        const y2 = cx * cx * cx + a * cx + b;
        if (y2 >= 0) {
          const cy = Math.sqrt(y2);
          const p1 = toCanvasCoords(cx, cy);
          if (first) {
            ctx.moveTo(p1.x, p1.y);
            first = false;
          } else {
            ctx.lineTo(p1.x, p1.y);
          }
        }
      }
      ctx.stroke();

      // Plot bottom half of curve
      first = true;
      ctx.beginPath();
      for (let cx = -2.63; cx < 6; cx += 0.02) {
        const y2 = cx * cx * cx + a * cx + b;
        if (y2 >= 0) {
          const cy = -Math.sqrt(y2);
          const p1 = toCanvasCoords(cx, cy);
          if (first) {
            ctx.moveTo(p1.x, p1.y);
            first = false;
          } else {
            ctx.lineTo(p1.x, p1.y);
          }
        }
      }
      ctx.stroke();
      ctx.shadowBlur = 0; // Reset shadow

      // 3. Mathematical Animation of P + Q = R
      // Define points P and Q (relative to curve)
      const px = -1;
      const py = Math.sqrt(px * px * px + a * px + b); // y^2 = -1 + 4 + 8 = 11 => py ~ 3.32
      const qx = 2;
      const qy = Math.sqrt(qx * qx * qx + a * qx + b); // y^2 = 8 - 8 + 8 = 8 => qy ~ 2.83

      // Calculate intersection line equation: y = m*x + c
      const m = (qy - py) / (qx - px);
      const c = py - m * px;

      // Find third intersection point Rx
      // Rx = m^2 - px - qx
      const rx = m * m - px - qx;
      const ry = m * rx + c;
      const ryReflected = -ry; // R = P + Q reflected

      const pCanvas = toCanvasCoords(px, py);
      const qCanvas = toCanvasCoords(qx, qy);
      const intersectCanvas = toCanvasCoords(rx, ry);
      const rCanvas = toCanvasCoords(rx, ryReflected);

      // Animation sequence
      const phase = (t % 8) / 8; // 0 to 1 loop

      // Phase A: Draw Points P & Q (0.0 to 0.2)
      if (phase >= 0) {
        ctx.fillStyle = '#a855f7';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#a855f7';
        ctx.beginPath();
        ctx.arc(pCanvas.x, pCanvas.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '14px monospace';
        ctx.fillText('P (Private Key Base)', pCanvas.x + 10, pCanvas.y - 10);

        ctx.fillStyle = '#3b82f6';
        ctx.shadowColor = '#3b82f6';
        ctx.beginPath();
        ctx.arc(qCanvas.x, qCanvas.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillText('Q (Ephemeral Nonce)', qCanvas.x + 10, qCanvas.y - 10);
      }

      // Phase B: Draw line PQ and intersection R' (0.2 to 0.5)
      if (phase > 0.25) {
        const progress = Math.min((phase - 0.25) / 0.25, 1);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(pCanvas.x, pCanvas.y);
        ctx.lineTo(
          pCanvas.x + (intersectCanvas.x - pCanvas.x) * progress,
          pCanvas.y + (intersectCanvas.y - pCanvas.y) * progress
        );
        ctx.stroke();
        ctx.setLineDash([]); // Reset dash

        if (progress === 1) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.7)';
          ctx.beginPath();
          ctx.arc(intersectCanvas.x, intersectCanvas.y, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#94a3b8';
          ctx.fillText("R' (Intersection)", intersectCanvas.x + 10, intersectCanvas.y + 15);
        }
      }

      // Phase C: Reflect R' across X-axis to R (0.5 to 0.8)
      if (phase > 0.55) {
        const progress = Math.min((phase - 0.55) / 0.25, 1);
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(intersectCanvas.x, intersectCanvas.y);
        ctx.lineTo(
          intersectCanvas.x,
          intersectCanvas.y + (rCanvas.y - intersectCanvas.y) * progress
        );
        ctx.stroke();

        if (progress === 1) {
          ctx.fillStyle = '#10b981';
          ctx.shadowColor = '#10b981';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(rCanvas.x, rCanvas.y, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillText('R = P + Q (Public Point / Proof)', rCanvas.x + 12, rCanvas.y - 5);
        }
      }

      // Zero-Knowledge Proof commitment animation (visualized as particles pulsing from G)
      if (isHovered) {
        ctx.strokeStyle = 'rgba(99, 102, 241, 0.4)';
        ctx.beginPath();
        ctx.arc(centerX(), centerY(), Math.abs(Math.sin(t) * 120), 0, Math.PI * 2);
        ctx.stroke();
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, [isHovered]);

  return (
    <div
      className="relative w-full h-[320px] md:h-[400px] rounded-2xl overflow-hidden glass-card"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="absolute top-4 left-4 z-10 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700/50">
        <span className="text-xs font-mono text-indigo-400 font-semibold tracking-wider">
          Elliptic Curve secp256k1 Point Arithmetic
        </span>
      </div>
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
