import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import * as THREE from "three";

interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Fallback rendered cleanly when WebGL context fails
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

interface PrismSceneProps {
  scrollProgressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}

function GeometricLockPrism({ scrollProgressRef, reducedMotion }: PrismSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Mesh>(null);

  const outerEdges = useMemo(() => {
    const base = new THREE.OctahedronGeometry(2.15, 0);
    return new THREE.EdgesGeometry(base);
  }, []);

  const innerEdges = useMemo(() => {
    const core = new THREE.OctahedronGeometry(1.18, 0);
    return new THREE.EdgesGeometry(core);
  }, []);

  const lockRingEdges = useMemo(() => {
    const box = new THREE.BoxGeometry(2.65, 2.65, 2.65);
    return new THREE.EdgesGeometry(box);
  }, []);

  useEffect(() => {
    return () => {
      outerEdges.dispose();
      innerEdges.dispose();
      lockRingEdges.dispose();
    };
  }, [outerEdges, innerEdges, lockRingEdges]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const progress = scrollProgressRef.current;

    const targetRotX = 0.35 + progress * Math.PI * 1.45;
    const targetRotY = 0.55 + progress * Math.PI * 2.6;

    if (reducedMotion) {
      groupRef.current.rotation.x = 0.42;
      groupRef.current.rotation.y = 0.65;
      return;
    }

    const damping = Math.min(1, delta * 8);
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      targetRotX,
      damping
    );
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      targetRotY,
      damping
    );

    if (innerRef.current) {
      innerRef.current.rotation.y = -progress * Math.PI * 1.8;
      innerRef.current.rotation.z = progress * Math.PI * 0.9;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Matte dark metallic faceted core */}
      <mesh>
        <octahedronGeometry args={[2.12, 0]} />
        <meshStandardMaterial
          color="#131318"
          metalness={0.85}
          roughness={0.28}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* Crisp structural white-zinc outer edge wireframe */}
      <lineSegments geometry={outerEdges}>
        <lineBasicMaterial color="#3F3F46" transparent opacity={0.7} />
      </lineSegments>

      {/* Outer orthogonal calibration frame */}
      <lineSegments geometry={lockRingEdges} rotation={[Math.PI / 4, Math.PI / 4, 0]}>
        <lineBasicMaterial color="#27272A" transparent opacity={0.55} />
      </lineSegments>

      {/* Inner crimson lock prism */}
      <mesh ref={innerRef}>
        <octahedronGeometry args={[1.16, 0]} />
        <meshStandardMaterial
          color="#1A0B10"
          metalness={0.75}
          roughness={0.32}
          transparent
          opacity={0.65}
        />
        <lineSegments geometry={innerEdges}>
          <lineBasicMaterial color="#E11D48" transparent opacity={0.85} />
        </lineSegments>
      </mesh>
    </group>
  );
}

function ProceduralSvgFallback({
  scrollYProgress,
  reducedMotion,
}: {
  scrollYProgress: ReturnType<typeof useScroll>["scrollYProgress"];
  reducedMotion: boolean;
}) {
  const rotateZ = useTransform(scrollYProgress, [0, 1], [0, reducedMotion ? 0 : 180]);
  const rotateX = useTransform(scrollYProgress, [0, 1], [12, reducedMotion ? 12 : 48]);
  const rotateY = useTransform(scrollYProgress, [0, 1], [-18, reducedMotion ? -18 : 162]);

  return (
    <motion.div
      style={{ rotateZ, rotateX, rotateY }}
      className="w-[340px] h-[340px] md:w-[440px] md:h-[440px] opacity-35"
    >
      <svg viewBox="0 0 240 240" className="w-full h-full" fill="none">
        <polygon
          points="120,14 214,120 120,226 26,120"
          stroke="#3F3F46"
          strokeWidth="1"
          fill="#111114"
          fillOpacity="0.65"
        />
        <polygon
          points="120,14 166,120 120,226 74,120"
          stroke="#52525B"
          strokeWidth="0.8"
        />
        <line x1="26" y1="120" x2="214" y2="120" stroke="#3F3F46" strokeWidth="0.8" />
        <polygon
          points="120,54 176,120 120,186 64,120"
          stroke="#E11D48"
          strokeWidth="1.2"
          fill="#1A0B10"
          fillOpacity="0.5"
        />
        <rect
          x="104"
          y="104"
          width="32"
          height="32"
          stroke="#E11D48"
          strokeWidth="1"
          transform="rotate(45 120 120)"
        />
      </svg>
    </motion.div>
  );
}

export function Background3D() {
  const { scrollYProgress } = useScroll();
  const scrollProgressRef = useRef<number>(0);
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [webglReady] = useState<boolean>(() => isWebGLAvailable());

  useEffect(() => {
    const unsubscribe = scrollYProgress.on("change", (latest) => {
      scrollProgressRef.current = latest;
    });
    return () => unsubscribe();
  }, [scrollYProgress]);

  const fallback = (
    <ProceduralSvgFallback
      scrollYProgress={scrollYProgress}
      reducedMotion={prefersReducedMotion}
    />
  );

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center overflow-hidden"
    >
      <div className="w-[460px] h-[460px] md:w-[620px] md:h-[620px] flex items-center justify-center opacity-55">
        {webglReady ? (
          <CanvasErrorBoundary fallback={fallback}>
            <Canvas
              dpr={[1, 1.75]}
              camera={{ position: [0, 0, 6.2], fov: 42 }}
              gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
              style={{ background: "transparent" }}
            >
              <ambientLight intensity={0.75} />
              <directionalLight position={[5, 6, 5]} intensity={1.8} color="#FFFFFF" />
              <directionalLight position={[-5, -4, 3]} intensity={0.9} color="#E11D48" />
              <GeometricLockPrism
                scrollProgressRef={scrollProgressRef}
                reducedMotion={prefersReducedMotion}
              />
            </Canvas>
          </CanvasErrorBoundary>
        ) : (
          fallback
        )}
      </div>
    </div>
  );
}
