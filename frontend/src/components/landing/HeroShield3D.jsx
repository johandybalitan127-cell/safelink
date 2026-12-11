import React, { useMemo, useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  Float,
  Html,
  Environment,
  Lightformer,
  ContactShadows,
  Sparkles as DreiSparkles,
} from '@react-three/drei';
import { Link as LinkIcon, MessageSquare, Receipt, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';

function supportsWebGL() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

/**
 * Escudo tecnológico 3D de calidad estudio (cristal ahumado + titanio pulido +
 * iluminación Lightformer + anillos orbitales con nodos en movimiento).
 */
function SafeLinkShieldMesh({ isMobile }) {
  const groupRef = useRef();
  const ring1Ref = useRef();
  const ring2Ref = useRef();
  const coreGlowRef = useRef();

  const { outerFrameGeo, glassBodyGeo, innerBezelGeo } = useMemo(() => {
    // Contorno elegante y geométrico tipo escudo corporativo
    const makeShieldShape = (s = 1) => {
      const shape = new THREE.Shape();
      shape.moveTo(0, 1.48 * s);
      shape.bezierCurveTo(0.42 * s, 1.44 * s, 0.88 * s, 1.24 * s, 1.12 * s, 1.02 * s);
      shape.lineTo(1.06 * s, -0.05 * s);
      shape.bezierCurveTo(1.0 * s, -0.84 * s, 0.46 * s, -1.32 * s, 0, -1.58 * s);
      shape.bezierCurveTo(-0.46 * s, -1.32 * s, -1.0 * s, -0.84 * s, -1.06 * s, -0.05 * s);
      shape.lineTo(-1.12 * s, 1.02 * s);
      shape.bezierCurveTo(-0.88 * s, 1.24 * s, -0.42 * s, 1.44 * s, 0, 1.48 * s);
      return shape;
    };

    // Marco metálico biselado exterior
    const outerShape = makeShieldShape(1.04);
    const outerGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelSegments: 8,
      steps: 1,
      bevelSize: 0.06,
      bevelThickness: 0.06,
      curveSegments: 32,
    });
    outerGeo.center();

    // Cuerpo principal de cristal oscuro con profundidad
    const mainShape = makeShieldShape(0.94);
    const bodyGeo = new THREE.ExtrudeGeometry(mainShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelSegments: 8,
      steps: 1,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      curveSegments: 32,
    });
    bodyGeo.center();

    // Bisel interior de precisión
    const innerShape = makeShieldShape(0.76);
    const bezelGeo = new THREE.ExtrudeGeometry(innerShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.025,
      bevelThickness: 0.025,
      curveSegments: 28,
    });
    bezelGeo.center();

    return { outerFrameGeo: outerGeo, glassBodyGeo: bodyGeo, innerBezelGeo: bezelGeo };
  }, []);

  useEffect(() => {
    return () => {
      outerFrameGeo.dispose();
      glassBodyGeo.dispose();
      innerBezelGeo.dispose();
    };
  }, [outerFrameGeo, glassBodyGeo, innerBezelGeo]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      const targetY = isMobile
        ? Math.sin(t * 0.4) * 0.28
        : state.pointer.x * 0.38 + Math.sin(t * 0.35) * 0.16;
      const targetX = isMobile ? Math.cos(t * 0.3) * 0.08 : -state.pointer.y * 0.22;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetY, delta * 2.4);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetX, delta * 2.4);
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.24;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= delta * 0.18;
    }
    if (coreGlowRef.current) {
      coreGlowRef.current.rotation.z = t * 0.25;
    }
  });

  return (
    <group ref={groupRef}>
      <Float speed={1.5} rotationIntensity={0.14} floatIntensity={0.35}>
        {/* Marco exterior metálico rosado con reflejos de estudio */}
        <mesh geometry={outerFrameGeo} position={[0, 0, -0.04]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#BE185D"
            emissive="#DB2777"
            emissiveIntensity={0.42}
            metalness={0.88}
            roughness={0.14}
            clearcoat={1}
            clearcoatRoughness={0.06}
          />
        </mesh>

        {/* Cuerpo frontal en cristal rosado profundo */}
        <mesh geometry={glassBodyGeo} position={[0, 0, 0.04]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#831843"
            emissive="#EC4899"
            emissiveIntensity={0.32}
            metalness={0.42}
            roughness={0.08}
            clearcoat={1}
            clearcoatRoughness={0.05}
            reflectivity={1}
          />
        </mesh>

        {/* Placa interior rosado metálico */}
        <mesh geometry={innerBezelGeo} position={[0, 0, 0.17]}>
          <meshPhysicalMaterial
            color="#9D174D"
            emissive="#F472B6"
            emissiveIntensity={0.28}
            metalness={0.78}
            roughness={0.16}
            clearcoat={0.95}
          />
        </mesh>

        {/* Emblema central minimalista en rosa perla y cristal */}
        <group position={[0, 0.04, 0.24]}>
          {/* Aro fino de precisión */}
          <mesh ref={coreGlowRef}>
            <torusGeometry args={[0.48, 0.016, 16, 64]} />
            <meshStandardMaterial
              color="#FCE7F3"
              emissive="#F472B6"
              emissiveIntensity={1.2}
              metalness={0.8}
              roughness={0.12}
            />
          </mesh>

          {/* Dos eslabones estilizados inclinados (inspirados en SafeLink) */}
          <group rotation={[0, 0, Math.PI / 4]}>
            <mesh position={[-0.1, 0, 0.02]}>
              <capsuleGeometry args={[0.055, 0.22, 12, 24]} />
              <meshPhysicalMaterial
                color="#FCE7F3"
                emissive="#F472B6"
                emissiveIntensity={0.85}
                metalness={0.88}
                roughness={0.1}
                clearcoat={1}
              />
            </mesh>
            <mesh position={[0.1, 0, 0.02]}>
              <capsuleGeometry args={[0.055, 0.22, 12, 24]} />
              <meshPhysicalMaterial
                color="#FBCFE8"
                emissive="#EC4899"
                emissiveIntensity={0.9}
                metalness={0.88}
                roughness={0.1}
                clearcoat={1}
              />
            </mesh>
            {/* Conector central */}
            <mesh position={[0, 0, 0.05]} rotation={[0, 0, Math.PI / 2]}>
              <capsuleGeometry args={[0.032, 0.16, 10, 20]} />
              <meshStandardMaterial
                color="#FFFFFF"
                emissive="#FCE7F3"
                emissiveIntensity={1.4}
                metalness={0.6}
                roughness={0.1}
              />
            </mesh>
          </group>
        </group>
      </Float>

      {/* Anillo orbital 1 con nodo luminoso rosado */}
      <group ref={ring1Ref} rotation={[1.18, 0.28, 0]}>
        <mesh>
          <torusGeometry args={[2.12, 0.01, 12, 100]} />
          <meshStandardMaterial color="#F9A8D4" emissive="#EC4899" emissiveIntensity={0.95} transparent opacity={0.5} />
        </mesh>
        <mesh position={[2.12, 0, 0]}>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshStandardMaterial color="#FFFFFF" emissive="#F472B6" emissiveIntensity={2.0} />
        </mesh>
      </group>

      {/* Anillo orbital 2 con nodo fucsia */}
      <group ref={ring2Ref} rotation={[1.38, -0.42, 0.25]}>
        <mesh>
          <torusGeometry args={[2.46, 0.008, 12, 100]} />
          <meshStandardMaterial color="#F472B6" emissive="#DB2777" emissiveIntensity={0.85} transparent opacity={0.35} />
        </mesh>
        <mesh position={[-2.46, 0, 0]}>
          <sphereGeometry args={[0.05, 16, 16]} />
          <meshStandardMaterial color="#FFFFFF" emissive="#DB2777" emissiveIntensity={2.0} />
        </mesh>
      </group>

      {/* Etiquetas orbitales espaciadas alrededor del escudo sin taparlo ni recortarse */}
      {!isMobile && (
        <>
          <FloatingSatellite position={[-2.05, 1.02, 0.15]} speed={1.6} icon={LinkIcon} label="Enlace web" accent="purple" />
          <FloatingSatellite position={[2.08, 0.92, 0.15]} speed={1.5} icon={MessageSquare} label="WhatsApp" accent="emerald" />
          <FloatingSatellite position={[2.02, -0.96, 0.2]} speed={1.7} icon={Receipt} label="SINPE Móvil" accent="pink" />
          <FloatingSatellite position={[-2.0, -1.0, 0.2]} speed={1.45} icon={Lock} label="Candado digital" accent="purple" />
          <FloatingSatellite position={[0.0, 1.88, 0.05]} speed={1.55} icon={ShieldAlert} label="Alerta activa" accent="amber" />
        </>
      )}

      <DreiSparkles
        count={isMobile ? 14 : 28}
        scale={[5.6, 4.4, 2.8]}
        size={1.8}
        speed={0.28}
        color="#E9D5FF"
        opacity={0.5}
      />
    </group>
  );
}

function FloatingSatellite({ position, speed, icon: Icon, label, accent }) {
  const accentMap = {
    purple: 'border-purple-400/25 text-purple-100 bg-[#140A24]/85',
    pink: 'border-pink-400/25 text-pink-100 bg-[#1D0922]/85',
    emerald: 'border-emerald-400/25 text-emerald-100 bg-[#0A1E1C]/85',
    amber: 'border-amber-400/25 text-amber-100 bg-[#211608]/85',
  };

  return (
    <Float speed={speed} rotationIntensity={0.05} floatIntensity={0.28} position={position}>
      <Html center distanceFactor={7.0} zIndexRange={[10, 0]}>
        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border backdrop-blur-xl shadow-lg whitespace-nowrap select-none pointer-events-none ${accentMap[accent]}`}
        >
          <Icon className="w-3.5 h-3.5 shrink-0 opacity-90" />
          <span className="text-[11px] font-medium tracking-tight">{label}</span>
        </div>
      </Html>
    </Float>
  );
}

export function HeroShieldFallback() {
  return (
    <div className="relative w-full h-[360px] sm:h-[460px] flex items-center justify-center">
      <div className="absolute w-64 h-64 rounded-full bg-gradient-to-tr from-[#9333EA]/25 to-[#DB2777]/20 blur-3xl animate-pulse" />
      <div className="relative z-10 w-44 h-44 rounded-3xl bg-gradient-to-br from-[#4C1D75] via-[#6D28D9] to-[#DB2777] p-0.5 shadow-2xl shadow-purple-500/30">
        <div className="w-full h-full rounded-[22px] bg-[#140724]/90 backdrop-blur-xl flex flex-col items-center justify-center gap-2 text-white">
          <ShieldCheck className="w-16 h-16 text-[#E9D5FF]" />
          <span className="text-xs font-medium tracking-wide text-purple-200">SafeLink Shield</span>
        </div>
      </div>
    </div>
  );
}

export default function HeroShield3D() {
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
    return <HeroShieldFallback />;
  }

  return (
    <div
      className="relative w-full h-[380px] sm:h-[480px] lg:h-[540px]"
      aria-label="Escudo tecnológico tridimensional de SafeLink AI"
    >
      <div className="absolute inset-10 rounded-full bg-[radial-gradient(circle_at_center,rgba(236,72,153,0.28),rgba(219,39,119,0.12)_50%,transparent_72%)] blur-2xl pointer-events-none" />
      <Canvas
        dpr={[1, 1.5]}
        shadows
        camera={{ position: [0, 0, 7.2], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        {/* Iluminación de estudio procedural en tonos rosados */}
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={2.6} position={[0, 5, 4]} scale={[10, 4, 1]} color="#FCE7F3" />
          <Lightformer form="ring" intensity={2.0} position={[-5, 2, 3]} scale={4} color="#F472B6" />
          <Lightformer form="rect" intensity={1.8} position={[5, -2, 3]} scale={[6, 4, 1]} color="#EC4899" />
          <Lightformer form="rect" intensity={1.2} position={[0, -5, 2]} scale={[10, 4, 1]} color="#9D174D" />
        </Environment>

        <ambientLight intensity={0.5} />
        <directionalLight position={[4, 6, 5]} intensity={1.6} color="#FFF1F2" castShadow />
        <pointLight position={[-4, -2, 3]} intensity={1.4} color="#EC4899" />
        <pointLight position={[3, 2, -3]} intensity={1.2} color="#F472B6" />

        <SafeLinkShieldMesh isMobile={isMobile} />

        <ContactShadows position={[0, -2.05, 0]} opacity={0.45} scale={7} blur={2.4} far={3.5} color="#9D174D" />
      </Canvas>
    </div>
  );
}
