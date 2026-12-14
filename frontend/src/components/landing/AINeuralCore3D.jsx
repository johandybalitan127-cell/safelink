import React, { useMemo, useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Html, Line } from '@react-three/drei';
import { ShieldCheck } from 'lucide-react';

const AGENT_NODES = [
  { name: 'MailGuard', pos: [-2.1, 1.2, 0.3], color: '#A855F7' },
  { name: 'LinkGuard', pos: [2.1, 1.15, 0.25], color: '#DB2777' },
  { name: 'ScamGuard', pos: [-2.35, -0.1, 0.4], color: '#C084FC' },
  { name: 'VisionGuard', pos: [2.35, -0.15, 0.35], color: '#F472B6' },
  { name: 'OfferGuard', pos: [-1.75, -1.35, 0.2], color: '#A855F7' },
  { name: 'CallGuard', pos: [1.75, -1.35, 0.25], color: '#DB2777' },
  { name: 'SafeAssistant', pos: [0, 1.85, 0.1], color: '#E879F9' },
  { name: 'SafeCoach', pos: [-0.85, -1.85, -0.2], color: '#C084FC' },
  { name: 'ThreatIntel', pos: [0.95, -1.85, -0.2], color: '#F472B6' },
];

function supportsWebGL() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

function NeuralCoreScene({ isMobile }) {
  const coreRef = useRef();
  const groupRef = useRef();
  const ringRef = useRef();

  const origin = useMemo(() => [0, 0, 0], []);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.35;
      coreRef.current.rotation.x += delta * 0.18;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.25;
      ringRef.current.rotation.x = 1.1 + Math.sin(t * 0.4) * 0.15;
    }
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.25) * 0.18;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Núcleo central de IA */}
      <Float speed={1.6} rotationIntensity={0.2} floatIntensity={0.25}>
        <mesh ref={coreRef}>
          <icosahedronGeometry args={[0.82, 2]} />
          <meshStandardMaterial
            color="#4C1D75"
            emissive="#9333EA"
            emissiveIntensity={0.85}
            wireframe
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.56, 32, 32]} />
          <meshPhysicalMaterial
            color="#7E22CE"
            emissive="#DB2777"
            emissiveIntensity={0.55}
            metalness={0.5}
            roughness={0.15}
            clearcoat={1}
          />
        </mesh>
      </Float>

      {/* Anillo orbital del núcleo */}
      <mesh ref={ringRef} rotation={[1.1, 0.3, 0]}>
        <torusGeometry args={[1.42, 0.018, 12, 72]} />
        <meshStandardMaterial color="#E9D5FF" emissive="#A855F7" emissiveIntensity={0.9} transparent opacity={0.65} />
      </mesh>

      {/* Nodos conectados de los 9 agentes reales */}
      {AGENT_NODES.map((node) => (
        <group key={node.name}>
          <Line
            points={[origin, node.pos]}
            color={node.color}
            lineWidth={1.1}
            transparent
            opacity={0.42}
          />
          <mesh position={node.pos}>
            <sphereGeometry args={[0.1, 16, 16]} />
            <meshStandardMaterial
              color="#FFFFFF"
              emissive={node.color}
              emissiveIntensity={1.4}
            />
          </mesh>
          {!isMobile && (
            <Html position={[node.pos[0], node.pos[1] - 0.24, node.pos[2]]} center distanceFactor={7.2}>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-[#1E0B36]/90 border border-purple-400/35 text-purple-100 whitespace-nowrap select-none pointer-events-none shadow-md">
                {node.name}
              </span>
            </Html>
          )}
        </group>
      ))}
    </group>
  );
}

export function AINeuralCoreFallback() {
  return (
    <div className="w-full h-[340px] sm:h-[420px] rounded-3xl bg-gradient-to-br from-[#2E0E4F] via-[#4C1D75] to-[#180828] border border-purple-500/30 flex flex-col items-center justify-center p-6 text-center gap-4">
      <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-[#9333EA] to-[#DB2777] flex items-center justify-center shadow-lg shadow-purple-500/30">
        <ShieldCheck className="w-10 h-10 text-white" />
      </div>
      <div className="flex flex-wrap justify-center gap-2 max-w-md">
        {AGENT_NODES.map((n) => (
          <span
            key={n.name}
            className="px-2.5 py-1 rounded-full text-[11px] font-mono bg-white/10 border border-white/15 text-purple-100"
          >
            {n.name}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function AINeuralCore3D() {
  const [canRender3D, setCanRender3D] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setIsMobile(window.innerWidth < 768);
    setCanRender3D(!prefersReduced && supportsWebGL());

    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  if (!canRender3D) {
    return <AINeuralCoreFallback />;
  }

  return (
    <div className="relative w-full h-[360px] sm:h-[440px] rounded-3xl bg-[#120624]/80 border border-purple-500/25 overflow-hidden shadow-2xl">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(147,51,234,0.25),transparent_65%)] pointer-events-none" />
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 5.6], fov: 46 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <ambientLight intensity={0.8} />
        <pointLight position={[4, 4, 4]} intensity={1.5} color="#E9D5FF" />
        <pointLight position={[-4, -3, 3]} intensity={1.3} color="#DB2777" />
        <NeuralCoreScene isMobile={isMobile} />
      </Canvas>
    </div>
  );
}
