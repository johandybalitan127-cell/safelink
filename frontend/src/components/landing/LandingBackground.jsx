import React, { useEffect, useRef } from 'react';

/**
 * Fondo tecnológico ligero en Canvas con partículas suaves, líneas de conexión
 * y parallax discreto al desplazamiento y cursor. Respeta prefers-reduced-motion.
 */
export default function LandingBackground({ isLight }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId;
    const isMobile = window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = isMobile ? 22 : 46;
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.8 + 1.0,
      accent: Math.random() > 0.72,
    }));

    const pointer = { x: width / 2, y: height / 2, active: false };
    let scrollY = window.scrollY;

    const onMouseMove = (e) => {
      if (isMobile) return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onScroll = () => {
      scrollY = window.scrollY;
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      const parallaxY = (scrollY * 0.06) % height;
      const offsetX = pointer.active ? (pointer.x / width - 0.5) * -18 : 0;
      const offsetY = pointer.active ? (pointer.y / height - 0.5) * -14 : 0;

      const lineColor = isLight ? '147, 51, 234' : '168, 85, 247';
      const pinkColor = '219, 39, 119';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;
      }

      // Líneas de conexión sutiles
      const maxDist = isMobile ? 110 : 145;
      ctx.lineWidth = 0.8;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        const ax = a.x + offsetX;
        const ay = ((a.y - parallaxY + height) % height) + offsetY;

        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const bx = b.x + offsetX;
          const by = ((b.y - parallaxY + height) % height) + offsetY;
          const dx = ax - bx;
          const dy = ay - by;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * (isLight ? 0.14 : 0.18);
            ctx.strokeStyle = `rgba(${lineColor}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
      }

      // Puntos luminosos
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const px = p.x + offsetX;
        const py = ((p.y - parallaxY + height) % height) + offsetY;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.accent
          ? `rgba(${pinkColor}, ${isLight ? 0.45 : 0.6})`
          : `rgba(${lineColor}, ${isLight ? 0.4 : 0.55})`;
        ctx.fill();
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, [isLight]);

  return (
    <div className="fixed inset-0 pointer-events-none select-none overflow-hidden z-0" aria-hidden="true">
      {/* Degradados ambientales suaves */}
      <div className="absolute -top-40 -left-32 w-[34rem] h-[34rem] rounded-full bg-[#9333EA]/15 dark:bg-[#9333EA]/20 blur-[120px]" />
      <div className="absolute top-1/3 -right-32 w-[30rem] h-[30rem] rounded-full bg-[#DB2777]/12 dark:bg-[#DB2777]/15 blur-[120px]" />
      <div className="absolute bottom-0 left-1/4 w-[28rem] h-[28rem] rounded-full bg-[#4C1D75]/15 blur-[130px]" />
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
