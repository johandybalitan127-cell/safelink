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
import {
  Link as LinkIcon,
  MessageSquare,
  Receipt,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';

function supportsWebGL() {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

/**
 * Construye una silueta de escudo moderna y precisa (más arquitectónica y afilada).
 */
function buildShieldShape(scale = 1) {
  const s = scale;
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.56 * s);
  shape.bezierCurveTo(0.42 * s, 1.50 * s, 0.88 * s, 1.32 * s, 1.16 * s, 1.08 * s);
  shape.bezierCurveTo(1.16 * s, 0.45 * s, 1.12 * s, -0.14 * s, 0.96 * s, -0.62 * s);
  shape.bezierCurveTo(0.76 * s, -1.16 * s, 0.36 * s, -1.46 * s, 0, -1.66 * s);
  shape.bezierCurveTo(-0.36 * s, -1.46 * s, -0.76 * s, -1.16 * s, -0.96 * s, -0.62 * s);
  shape.bezierCurveTo(-1.12 * s, -0.14 * s, -1.16 * s, 0.45 * s, -1.16 * s, 1.08 * s);
  shape.bezierCurveTo(-0.88 * s, 1.32 * s, -0.42 * s, 1.50 * s, 0, 1.56 * s);
  return shape;
}

/**
 * Construye un marco hueco con forma de escudo (borde luminoso biselado) sin tapar el cristal interior.
 */
function buildHollowShieldFrame(outerScale, innerScale) {
  const outer = buildShieldShape(outerScale);
  const holePoints = buildShieldShape(innerScale).getPoints(48);
  const hole = new THREE.Path(holePoints);
  outer.holes.push(hole);
  return outer;
}

/**
 * Construye un eslabón de cadena 3D real (forma stadium/cápsula hueca) en tubo redondeado.
 */
function buildChainLinkGeometry(length = 0.28, radius = 0.14, tube = 0.044) {
  const half = length / 2;
  const points = [];
  const arcSegs = 16;

  // Semicírculo superior (+Y)
  for (let i = 0; i <= arcSegs; i++) {
    const a = (i / arcSegs) * Math.PI;
    points.push(new THREE.Vector3(Math.cos(a) * radius, half + Math.sin(a) * radius, 0));
  }
  // Semicírculo inferior (-Y)
  for (let i = 0; i <= arcSegs; i++) {
    const a = Math.PI + (i / arcSegs) * Math.PI;
    points.push(new THREE.Vector3(Math.cos(a) * radius, -half + Math.sin(a) * radius, 0));
  }

  const curve = new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.2);
  return new THREE.TubeGeometry(curve, 64, tube, 18, true);
}

/**
 * Escudo 3D de calidad estudio (chasis de titanio obsidiana, bisel luminoso rosa metálico,
 * placa de cristal ahumado con escaneo activo, eslabones 3D entrelazados y anillos giroscópicos).
 */
function SafeLinkShieldMesh({ isMobile }) {
  const rootRef = useRef();
  const scanBeamRef = useRef();
  const hudRingRef = useRef();
  const outerGyroRef = useRef();
  const midGyroRef = useRef();
  const innerGyroRef = useRef();
  const coreOctaRef = useRef();

  const geometries = useMemo(() => {
    // 1. Chasis trasero en titanio obsidiana oscuro (da volumen real y contraste)
    const chassisGeo = new THREE.ExtrudeGeometry(buildShieldShape(1.04), {
      depth: 0.22,
      bevelEnabled: true,
      bevelSegments: 10,
      steps: 1,
      bevelSize: 0.065,
      bevelThickness: 0.065,
      curveSegments: 40,
    });
    chassisGeo.center();

    // 2. Borde frontal biselado hueco en rosa metálico cepillado
    const rimGeo = new THREE.ExtrudeGeometry(buildHollowShieldFrame(1.055, 0.91), {
      depth: 0.09,
      bevelEnabled: true,
      bevelSegments: 6,
      steps: 1,
      bevelSize: 0.024,
      bevelThickness: 0.024,
      curveSegments: 40,
    });
    rimGeo.center();

    // 3. Bisel interior fino luminoso (acento de precisión)
    const innerEdgeGeo = new THREE.ExtrudeGeometry(buildHollowShieldFrame(0.84, 0.805), {
      depth: 0.03,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      curveSegments: 36,
    });
    innerEdgeGeo.center();

    // 4. Placa frontal de cristal ahumado con refracción/brillo
    const crystalGeo = new THREE.ExtrudeGeometry(buildShieldShape(0.92), {
      depth: 0.14,
      bevelEnabled: true,
      bevelSegments: 8,
      steps: 1,
      bevelSize: 0.035,
      bevelThickness: 0.035,
      curveSegments: 40,
    });
    crystalGeo.center();

    // 5. Eslabón 3D esculpido real (se instancia dos veces entrelazado)
    const chainLinkGeo = buildChainLinkGeometry(0.24, 0.125, 0.042);

    // 6. Arco segmentado para el dial HUD central
    const hudArcGeo = new THREE.TorusGeometry(0.56, 0.011, 12, 48, Math.PI * 0.62);

    return {
      chassisGeo,
      rimGeo,
      innerEdgeGeo,
      crystalGeo,
      chainLinkGeo,
      hudArcGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();

    if (rootRef.current) {
      const targetY = isMobile
        ? Math.sin(t * 0.45) * 0.24
        : state.pointer.x * 0.42 + Math.sin(t * 0.35) * 0.14;
      const targetX = isMobile ? Math.cos(t * 0.35) * 0.07 : -state.pointer.y * 0.24;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetY, delta * 2.6);
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetX, delta * 2.6);
    }

    // Haz de escaneo vertical sobre el cristal del escudo
    if (scanBeamRef.current) {
      scanBeamRef.current.position.y = Math.sin(t * 1.35) * 0.98;
      const edgeFade = 1 - Math.abs(Math.sin(t * 1.35)) * 0.65;
      scanBeamRef.current.scale.x = 0.68 + edgeFade * 0.32;
    }

    if (hudRingRef.current) {
      hudRingRef.current.rotation.z = t * 0.32;
    }
    if (outerGyroRef.current) {
      outerGyroRef.current.rotation.z += delta * 0.16;
    }
    if (midGyroRef.current) {
      midGyroRef.current.rotation.z -= delta * 0.24;
    }
    if (innerGyroRef.current) {
      innerGyroRef.current.rotation.z += delta * 0.34;
    }
    if (coreOctaRef.current) {
      coreOctaRef.current.rotation.y = t * 0.55;
      coreOctaRef.current.rotation.x = Math.sin(t * 0.4) * 0.25;
    }
  });

  // 12 marcas de precisión alrededor del dial central
  const dialTicks = useMemo(() => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2), []);

  return (
    <group ref={rootRef}>
      <Float speed={1.4} rotationIntensity={0.1} floatIntensity={0.28}>
        {/* 1. Chasis principal de titanio oscuro obsidiana */}
        <mesh geometry={geometries.chassisGeo} position={[0, 0, -0.09]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#150B24"
            metalness={0.94}
            roughness={0.18}
            clearcoat={1}
            clearcoatRoughness={0.08}
            reflectivity={1}
          />
        </mesh>

        {/* 2. Marco exterior metálico en rosa oro / magenta pulido */}
        <mesh geometry={geometries.rimGeo} position={[0, 0, 0.04]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#DB2777"
            emissive="#9D174D"
            emissiveIntensity={0.18}
            metalness={0.92}
            roughness={0.12}
            clearcoat={1}
            clearcoatRoughness={0.05}
            reflectivity={1}
          />
        </mesh>

        {/* 3. Placa de cristal ahumado translúcido */}
        <mesh geometry={geometries.crystalGeo} position={[0, 0, 0.06]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#2A0E38"
            emissive="#BE185D"
            emissiveIntensity={0.09}
            metalness={0.15}
            roughness={0.06}
            transmission={0.48}
            thickness={0.75}
            ior={1.46}
            attenuationColor="#EC4899"
            attenuationDistance={1.6}
            clearcoat={1}
            clearcoatRoughness={0.04}
          />
        </mesh>

        {/* 4. Prisma energético facetado interno visible a través del cristal */}
        <mesh ref={coreOctaRef} position={[0, 0.04, 0.01]}>
          <octahedronGeometry args={[0.38, 0]} />
          <meshStandardMaterial
            color="#F472B6"
            emissive="#EC4899"
            emissiveIntensity={0.9}
            wireframe
            transparent
            opacity={0.32}
          />
        </mesh>

        {/* 5. Bisel interior de precisión luminoso */}
        <mesh geometry={geometries.innerEdgeGeo} position={[0, 0, 0.16]}>
          <meshStandardMaterial
            color="#FBCFE8"
            emissive="#F472B6"
            emissiveIntensity={0.9}
            metalness={0.85}
            roughness={0.15}
          />
        </mesh>

        {/* 6. Haz de escaneo láser rosa translúcido barriendo el escudo */}
        <mesh ref={scanBeamRef} position={[0, 0, 0.185]}>
          <planeGeometry args={[1.42, 0.045]} />
          <meshBasicMaterial
            color="#F9A8D4"
            transparent
            opacity={0.42}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {/* 7. Emblema central: Dial HUD de precisión + Eslabones 3D entrelazados reales */}
        <group position={[0, 0.04, 0.22]}>
          {/* Dial HUD segmentado rotatorio */}
          <group ref={hudRingRef}>
            <mesh geometry={geometries.hudArcGeo} rotation={[0, 0, 0.2]}>
              <meshStandardMaterial
                color="#FCE7F3"
                emissive="#F472B6"
                emissiveIntensity={1.15}
                metalness={0.8}
                roughness={0.15}
              />
            </mesh>
            <mesh geometry={geometries.hudArcGeo} rotation={[0, 0, Math.PI + 0.2]}>
              <meshStandardMaterial
                color="#F9A8D4"
                emissive="#EC4899"
                emissiveIntensity={1.0}
                metalness={0.8}
                roughness={0.15}
              />
            </mesh>
            {dialTicks.map((angle, idx) => (
              <mesh
                key={idx}
                position={[Math.cos(angle) * 0.64, Math.sin(angle) * 0.64, 0]}
                rotation={[0, 0, angle]}
              >
                <boxGeometry args={[idx % 3 === 0 ? 0.055 : 0.028, 0.01, 0.01]} />
                <meshBasicMaterial color={idx % 3 === 0 ? '#FCE7F3' : '#F472B6'} transparent opacity={0.75} />
              </mesh>
            ))}
          </group>

          {/* Dos eslabones de cadena metálicos 3D auténticamente entrelazados */}
          <group rotation={[0, 0, -Math.PI / 4]} scale={0.95}>
            {/* Eslabón superior (cromo rosa perla) */}
            <mesh
              geometry={geometries.chainLinkGeo}
              position={[0, 0.13, 0.03]}
              rotation={[0, 0.22, 0]}
              castShadow
            >
              <meshPhysicalMaterial
                color="#FFF1F2"
                emissive="#F472B6"
                emissiveIntensity={0.28}
                metalness={0.95}
                roughness={0.08}
                clearcoat={1}
                clearcoatRoughness={0.04}
              />
            </mesh>
            {/* Eslabón inferior entrelazado en perpendicular */}
            <mesh
              geometry={geometries.chainLinkGeo}
              position={[0, -0.13, 0.03]}
              rotation={[0, Math.PI / 2 - 0.22, 0]}
              castShadow
            >
              <meshPhysicalMaterial
                color="#F472B6"
                emissive="#DB2777"
                emissiveIntensity={0.35}
                metalness={0.92}
                roughness={0.1}
                clearcoat={1}
                clearcoatRoughness={0.04}
              />
            </mesh>
          </group>
        </group>
      </Float>

      {/* Órbitas giroscópicas 3D de alta precisión */}
      {/* Órbita exterior: acero rosa translúcido con doble baliza */}
      <group ref={outerGyroRef} rotation={[1.22, 0.34, 0.1]}>
        <mesh>
          <torusGeometry args={[2.32, 0.008, 12, 128]} />
          <meshStandardMaterial
            color="#F9A8D4"
            emissive="#EC4899"
            emissiveIntensity={0.75}
            transparent
            opacity={0.36}
          />
        </mesh>
        <mesh position={[2.32, 0, 0]}>
          <octahedronGeometry args={[0.06, 0]} />
          <meshStandardMaterial color="#FFFFFF" emissive="#F472B6" emissiveIntensity={2.2} />
        </mesh>
        <mesh position={[-2.32, 0, 0]}>
          <sphereGeometry args={[0.036, 14, 14]} />
          <meshStandardMaterial color="#E9D5FF" emissive="#A855F7" emissiveIntensity={1.8} />
        </mesh>
      </group>

      {/* Órbita media inclinada en contra-rotación */}
      <group ref={midGyroRef} rotation={[1.42, -0.46, 0.32]}>
        <mesh>
          <torusGeometry args={[1.94, 0.011, 14, 128]} />
          <meshStandardMaterial
            color="#F472B6"
            emissive="#DB2777"
            emissiveIntensity={0.9}
            metalness={0.7}
            roughness={0.2}
            transparent
            opacity={0.52}
          />
        </mesh>
        <mesh position={[0, 1.94, 0]}>
          <sphereGeometry args={[0.048, 16, 16]} />
          <meshStandardMaterial color="#FFF1F2" emissive="#EC4899" emissiveIntensity={2.4} />
        </mesh>
      </group>

      {/* Micro-órbita interior sutil */}
      <group ref={innerGyroRef} rotation={[-0.95, 0.55, 0]}>
        <mesh>
          <torusGeometry args={[1.64, 0.006, 10, 96, Math.PI * 1.35]} />
          <meshStandardMaterial
            color="#C084FC"
            emissive="#A855F7"
            emissiveIntensity={1.0}
            transparent
            opacity={0.42}
          />
        </mesh>
      </group>

      {/* Tarjetas flotantes de telemetría estilo Linear / Apple Glass */}
      {!isMobile && (
        <>
          <FloatingTelemetryCard
            position={[-2.18, 1.05, 0.15]}
            speed={1.5}
            icon={LinkIcon}
            title="Enlace web"
            subtitle="Escaneo SSL · URL"
            accent="violet"
          />
          <FloatingTelemetryCard
            position={[2.22, 0.98, 0.15]}
            speed={1.45}
            icon={MessageSquare}
            title="WhatsApp"
            subtitle="Filtro antiphishing"
            accent="emerald"
          />
          <FloatingTelemetryCard
            position={[2.16, -1.04, 0.2]}
            speed={1.6}
            icon={Receipt}
            title="SINPE Móvil"
            subtitle="Verificación visual"
            accent="pink"
          />
          <FloatingTelemetryCard
            position={[-2.14, -1.04, 0.2]}
            speed={1.4}
            icon={Lock}
            title="Candado digital"
            subtitle="Protección activa"
            accent="violet"
          />
          <FloatingTelemetryCard
            position={[0, 1.98, 0.08]}
            speed={1.55}
            icon={ShieldAlert}
            title="Escudo IA Activo"
            subtitle="Detección en tiempo real"
            accent="rose"
            pulse
          />
        </>
      )}

      <DreiSparkles
        count={isMobile ? 16 : 36}
        scale={[5.8, 4.6, 3.0]}
        size={1.6}
        speed={0.22}
        color="#FBCFE8"
        opacity={0.55}
      />
    </group>
  );
}

function FloatingTelemetryCard({ position, speed, icon: Icon, title, subtitle, accent, pulse = false }) {
  const styles = {
    rose: {
      border: 'border-pink-400/30',
      bg: 'bg-[#17091E]/85',
      iconBg: 'bg-pink-500/20 text-pink-300 border-pink-400/30',
      dot: 'bg-pink-400',
    },
    pink: {
      border: 'border-fuchsia-400/30',
      bg: 'bg-[#190A24]/85',
      iconBg: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/30',
      dot: 'bg-fuchsia-400',
    },
    violet: {
      border: 'border-purple-400/25',
      bg: 'bg-[#120A22]/85',
      iconBg: 'bg-purple-500/20 text-purple-300 border-purple-400/30',
      dot: 'bg-purple-400',
    },
    emerald: {
      border: 'border-emerald-400/25',
      bg: 'bg-[#081A18]/85',
      iconBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
      dot: 'bg-emerald-400',
    },
  };

  const s = styles[accent] || styles.rose;

  return (
    <Float speed={speed} rotationIntensity={0.04} floatIntensity={0.22} position={position}>
      <Html center distanceFactor={7.2} zIndexRange={[10, 0]}>
        <div
          className={`flex items-center gap-2.5 pl-2 pr-3.5 py-2 rounded-2xl border ${s.border} ${s.bg} backdrop-blur-2xl shadow-[0_12px_32px_rgba(0,0,0,0.48)] whitespace-nowrap select-none pointer-events-none`}
        >
          <div className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 ${s.iconBg}`}>
            <Icon className="w-3.5 h-3.5" />
          </div>
          <div className="flex flex-col leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold tracking-tight text-white/95">{title}</span>
              <span className="relative flex h-1.5 w-1.5">
                {pulse && (
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${s.dot}`} />
                )}
                <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${s.dot}`} />
              </span>
            </div>
            <span className="text-[9.5px] font-medium text-white/55 tracking-normal">{subtitle}</span>
          </div>
        </div>
      </Html>
    </Float>
  );
}

export function HeroShieldFallback() {
  return (
    <div className="relative w-full h-[360px] sm:h-[460px] flex items-center justify-center">
      <div className="absolute w-64 h-64 rounded-full bg-gradient-to-tr from-[#EC4899]/25 to-[#9333EA]/20 blur-3xl animate-pulse" />
      <div className="relative z-10 w-44 h-44 rounded-3xl bg-gradient-to-br from-[#DB2777] via-[#9333EA] to-[#1E0B2E] p-0.5 shadow-2xl shadow-pink-500/25">
        <div className="w-full h-full rounded-[22px] bg-[#12071D]/90 backdrop-blur-xl flex flex-col items-center justify-center gap-2 text-white">
          <ShieldCheck className="w-16 h-16 text-pink-200" />
          <span className="text-xs font-medium tracking-wide text-pink-200">SafeLink Shield</span>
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
      className="relative w-full h-[380px] sm:h-[480px] lg:h-[550px]"
      aria-label="Escudo tecnológico tridimensional de SafeLink AI"
    >
      {/* Halo ambiental sutil multicapa */}
      <div className="absolute inset-8 rounded-full bg-[radial-gradient(circle_at_center,rgba(236,72,153,0.22),rgba(147,51,234,0.12)_48%,transparent_72%)] blur-3xl pointer-events-none" />

      <Canvas
        dpr={[1, 2]}
        shadows
        camera={{ position: [0, 0, 7.3], fov: 40 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.15,
        }}
      >
        {/* Estudio de iluminación HDR procedural para reflejos nítidos en cristal y titanio */}
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={3.2} position={[0, 6, 4]} scale={[10, 3.5, 1]} color="#FFF1F2" />
          <Lightformer form="ring" intensity={2.4} position={[-5, 2.5, 3]} scale={4.5} color="#F472B6" />
          <Lightformer form="rect" intensity={2.0} position={[5.5, -1.5, 3]} scale={[6, 3.5, 1]} color="#C084FC" />
          <Lightformer form="rect" intensity={1.8} position={[0, -5, 2]} scale={[10, 3, 1]} color="#DB2777" />
          <Lightformer form="rect" intensity={2.6} position={[0, 1, -5]} scale={[8, 6, 1]} color="#EC4899" />
        </Environment>

        <ambientLight intensity={0.35} />
        <directionalLight position={[4.5, 6.5, 5.5]} intensity={2.1} color="#FFF5F7" castShadow />
        <pointLight position={[-4.5, 1.5, 3.5]} intensity={1.8} color="#EC4899" />
        <pointLight position={[4, -2.5, 3]} intensity={1.4} color="#A855F7" />
        <spotLight position={[0, 5, -4]} angle={0.6} penumbra={1} intensity={2.4} color="#F472B6" />

        <SafeLinkShieldMesh isMobile={isMobile} />

        <ContactShadows
          position={[0, -2.1, 0]}
          opacity={0.5}
          scale={7.2}
          blur={2.6}
          far={3.6}
          color="#831843"
        />
      </Canvas>
    </div>
  );
}
