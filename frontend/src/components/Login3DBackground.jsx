import React, { useEffect, useRef } from 'react';

/**
 * Fondo 3D animado de alta visibilidad en Canvas:
 * - Rejilla 3D en perspectiva (plano inferior cibernético)
 * - Red de nodos 3D rotando en el espacio con conexiones brillantes
 * - Orbes de profundidad en morado (#9333EA) y fucsia (#DB2777)
 */
export default function Login3DBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const FOV = 380;
    const NODE_COUNT = 75;
    const nodes = Array.from({ length: NODE_COUNT }, () => ({
      x: (Math.random() - 0.5) * 1200,
      y: (Math.random() - 0.5) * 750,
      z: Math.random() * 750 + 80,
      vx: (Math.random() - 0.5) * 0.55,
      vy: (Math.random() - 0.5) * 0.55,
      vz: (Math.random() - 0.5) * 0.7,
      color: Math.random() > 0.35 ? '#9333EA' : '#DB2777',
    }));

    let angle = 0;
    let gridOffset = 0;

    const project = (x, y, z, cx, cy) => {
      if (z <= 20) return null;
      const scale = FOV / z;
      return {
        sx: cx + x * scale,
        sy: cy + y * scale,
        scale,
        z,
      };
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      angle += 0.0028;
      gridOffset = (gridOffset + 1.2) % 80;

      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const cx = width / 2;
      const cy = height / 2;

      // 1. Rejilla 3D en perspectiva (suelo cibernético)
      const floorY = 230;
      ctx.lineWidth = 1;
      for (let gx = -900; gx <= 900; gx += 90) {
        const p1 = project(gx, floorY, 100, cx, cy);
        const p2 = project(gx, floorY, 900, cx, cy);
        if (p1 && p2) {
          ctx.strokeStyle = 'rgba(147, 51, 234, 0.22)';
          ctx.beginPath();
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.stroke();
        }
      }
      for (let gz = 100 + gridOffset; gz <= 900; gz += 80) {
        const p1 = project(-900, floorY, gz, cx, cy);
        const p2 = project(900, floorY, gz, cx, cy);
        if (p1 && p2) {
          const fade = Math.max(0.05, 0.28 * (1 - gz / 950));
          ctx.strokeStyle = `rgba(219, 39, 119, ${fade.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.stroke();
        }
      }

      // 2. Nodos 3D rotando
      const projected = [];
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        n.z += n.vz;

        if (n.x > 620 || n.x < -620) n.vx *= -1;
        if (n.y > 380 || n.y < -380) n.vy *= -1;
        if (n.z > 850 || n.z < 90) n.vz *= -1;

        const rx = n.x * cosA - (n.z - 450) * sinA;
        const rz = n.x * sinA + (n.z - 450) * cosA + 450;
        const p = project(rx, n.y, rz, cx, cy);
        if (p) {
          projected.push({ ...p, color: n.color });
        }
      }

      // 3. Conexiones 3D
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const a = projected[i];
          const b = projected[j];
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 165) {
            const alpha = (1 - dist / 165) * 0.45;
            ctx.strokeStyle = `rgba(147, 51, 234, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      // 4. Partículas 3D con brillo
      for (let i = 0; i < projected.length; i++) {
        const p = projected[i];
        const radius = Math.max(1.8, 5.2 * p.scale);
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.min(0.9, p.scale * 1.1);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none select-none z-0">
      <div className="absolute -top-28 -left-28 w-[28rem] h-[28rem] rounded-full bg-[#9333EA]/20 blur-3xl" />
      <div className="absolute -bottom-28 -right-28 w-[28rem] h-[28rem] rounded-full bg-[#DB2777]/20 blur-3xl" />
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
