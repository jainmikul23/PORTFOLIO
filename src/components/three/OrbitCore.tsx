"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const MODEL_HD = "/models/orbit-core-hd.glb";
const MODEL_LITE = "/models/orbit-core-lite.glb";

interface NetworkInformation {
  saveData?: boolean;
  effectiveType?: string;
}

function selectModelPath(): string {
  if (typeof window === "undefined") return MODEL_HD;

  const isNarrow = window.matchMedia("(max-width: 768px)").matches;
  const conn = (navigator as Navigator & { connection?: NetworkInformation }).connection;
  const saveData = Boolean(conn?.saveData) || conn?.effectiveType === "2g";
  const lowCores =
    typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 4;

  return isNarrow || saveData || lowCores ? MODEL_LITE : MODEL_HD;
}

/**
 * Generates a soft PMREM studio environment so KHR transmission glass,
 * clearcoat lacquer, and brushed titanium rings reflect crisply.
 */
function StudioEnvironment() {
  const { gl, scene, invalidate } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = pmrem.fromScene(room, 0.045);
    const previous = scene.environment;

    scene.environment = target.texture;
    if ("environmentIntensity" in scene) {
      (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.55;
    }
    invalidate();

    room.dispose();
    pmrem.dispose();

    return () => {
      scene.environment = previous;
      target.dispose();
    };
  }, [gl, scene, invalidate]);

  return null;
}

class CanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat) continue;
        for (const key of Object.keys(mat)) {
          const val = (mat as unknown as Record<string, unknown>)[key];
          if (val instanceof THREE.Texture) {
            val.dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}

interface OrbitCoreModelProps {
  reduced: boolean;
  paused: boolean;
  onReady?: () => void;
}

function OrbitCoreModel({ reduced, paused, onReady }: OrbitCoreModelProps) {
  const { invalidate } = useThree();
  const pivotRef = useRef<THREE.Group>(null);
  const [gltf, setGltf] = useState<GLTF | null>(null);

  const scrollTargetRef = useRef(0);
  const scrollSmoothRef = useRef(0);
  const lastScrollRef = useRef(0);
  const visibleRef = useRef(true);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionRef = useRef<THREE.AnimationAction | null>(null);
  const rampTexturesRef = useRef<THREE.Texture[]>([]);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const modelUrl = useMemo(() => selectModelPath(), []);

  useEffect(() => {
    let active = true;
    let loadedRoot: THREE.Object3D | null = null;

    async function loadModel() {
      await MeshoptDecoder.ready;
      if (!active) return;

      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);

      loader.load(
        modelUrl,
        (loaded) => {
          if (!active) {
            disposeObjectTree(loaded.scene);
            return;
          }
          loadedRoot = loaded.scene;

          // Collect inner orb gradient textures for seamless scroll offset animation
          const rampTextures: THREE.Texture[] = [];
          const innerOrb = loaded.scene.getObjectByName("InnerOrb_Gradient");
          if (innerOrb instanceof THREE.Mesh) {
            const mats = Array.isArray(innerOrb.material)
              ? innerOrb.material
              : [innerOrb.material];
            for (const mat of mats) {
              if (mat instanceof THREE.MeshStandardMaterial) {
                if (mat.map) {
                  mat.map.wrapS = THREE.RepeatWrapping;
                  mat.map.wrapT = THREE.RepeatWrapping;
                  rampTextures.push(mat.map);
                }
                if (mat.emissiveMap && mat.emissiveMap !== mat.map) {
                  mat.emissiveMap.wrapS = THREE.RepeatWrapping;
                  mat.emissiveMap.wrapT = THREE.RepeatWrapping;
                  rampTextures.push(mat.emissiveMap);
                }
              }
            }
          }
          rampTexturesRef.current = rampTextures;

          // Wire IdleOrbit 120s loop animation clip
          const idleClip =
            THREE.AnimationClip.findByName(loaded.animations, "IdleOrbit") ??
            loaded.animations[0];

          if (idleClip) {
            const mixer = new THREE.AnimationMixer(loaded.scene);
            const action = mixer.clipAction(idleClip);
            action.setLoop(THREE.LoopRepeat, Infinity);
            action.play();
            // Evaluate frame 0 cleanly so initial static frame looks balanced
            mixer.setTime(4);
            mixerRef.current = mixer;
            actionRef.current = action;
          }

          setGltf(loaded);
          invalidate();
          onReadyRef.current?.();
        },
        undefined,
        () => {
          // Graceful no-op fallback: underlying CSS orbital frame remains visible
          if (active) onReadyRef.current?.();
        },
      );
    }

    loadModel();

    return () => {
      active = false;
      mixerRef.current?.stopAllAction();
      mixerRef.current = null;
      actionRef.current = null;
      rampTexturesRef.current = [];
      if (loadedRoot) {
        disposeObjectTree(loadedRoot);
      }
    };
  }, [modelUrl, invalidate]);

  // Dispose GPU geometries & textures when unmounting loaded GLTF
  useEffect(() => {
    return () => {
      if (gltf?.scene) {
        disposeObjectTree(gltf.scene);
      }
    };
  }, [gltf]);

  useEffect(() => {
    const updateScroll = () => {
      const scrollable = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1,
      );
      scrollTargetRef.current = Math.min(Math.max(window.scrollY / scrollable, 0), 1);
      invalidate();
    };

    const handleVisibility = () => {
      visibleRef.current = !document.hidden;
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("scroll", updateScroll);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [invalidate]);

  useFrame((state, delta) => {
    if (!pivotRef.current || !visibleRef.current || !gltf) return;

    const clampedDelta = Math.min(delta, 0.05);
    const ease = 1 - Math.exp(-clampedDelta * 4.5);

    // 1. Damped normalized page scroll progress (0 -> 1)
    const prevScroll = lastScrollRef.current;
    scrollSmoothRef.current = THREE.MathUtils.lerp(
      scrollSmoothRef.current,
      scrollTargetRef.current,
      ease,
    );
    const scrollDelta = scrollSmoothRef.current - prevScroll;
    lastScrollRef.current = scrollSmoothRef.current;

    // 2. Drive seamless vertical color-ramp offset on the inner orb
    const orbOffsetY = reduced ? 0 : scrollSmoothRef.current;
    for (const tex of rampTexturesRef.current) {
      tex.offset.y = orbOffsetY;
    }

    // 3. Advance IdleOrbit mixer (idle time + tactile scroll momentum)
    const mixer = mixerRef.current;
    if (mixer) {
      const idleIncrement = reduced || paused ? 0 : clampedDelta * 1.15;
      const scrollScrub = reduced ? 0 : scrollDelta * 14;
      const nextStep = idleIncrement + scrollScrub;
      if (Math.abs(nextStep) > 1e-6) {
        // Keep time positive inside the 120s clip
        if (nextStep < 0 && mixer.time + nextStep < 0) {
          mixer.setTime(120 + ((mixer.time + nextStep) % 120));
        } else {
          mixer.update(nextStep);
        }
      }
    }

    // 4. Subtle sculpted float & pointer/scroll parallax on whole core
    if (!reduced) {
      const targetRotY = -0.22 + scrollSmoothRef.current * 0.85 + state.pointer.x * 0.16;
      const targetRotX = 0.08 - scrollSmoothRef.current * 0.25 - state.pointer.y * 0.1;

      pivotRef.current.rotation.y = THREE.MathUtils.lerp(
        pivotRef.current.rotation.y,
        targetRotY,
        ease,
      );
      pivotRef.current.rotation.x = THREE.MathUtils.lerp(
        pivotRef.current.rotation.x,
        targetRotX,
        ease,
      );

      if (!paused) {
        pivotRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.65) * 0.055;
      }
    }
  });

  if (!gltf) return null;

  return (
    <group ref={pivotRef} scale={0.94}>
      <primitive object={gltf.scene} />
    </group>
  );
}

export interface OrbitCoreProps {
  paused?: boolean;
  onReady?: () => void;
}

export default function OrbitCore({ paused = false, onReady }: OrbitCoreProps) {
  const [reduced, setReduced] = useState(false);
  const [inView, setInView] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { threshold: 0.01 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} style={{ width: "100%", height: "100%" }}>
      <CanvasBoundary>
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0.35, 7.0], fov: 35 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            toneMapping: THREE.NeutralToneMapping,
            toneMappingExposure: 1.05,
          }}
          frameloop={reduced || paused || !inView ? "demand" : "always"}
          aria-hidden="true"
        >
          <StudioEnvironment />
          <ambientLight intensity={0.35} color="#FAF8F5" />
          <directionalLight position={[4, 6, 5]} intensity={1.35} color="#FAF8F5" />
          <directionalLight position={[-5, 2, 3]} intensity={0.95} color="#8FA89A" />
          <directionalLight position={[0, -4, -3]} intensity={0.65} color="#E3DACB" />
          <Suspense fallback={null}>
            <OrbitCoreModel reduced={reduced} paused={paused} onReady={onReady} />
          </Suspense>
        </Canvas>
      </CanvasBoundary>
    </div>
  );
}
