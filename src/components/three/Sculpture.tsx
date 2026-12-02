"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

function StudioEnvironment() {
  const { gl, scene, invalidate } = useThree();
  useEffect(() => {
    const generator = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = generator.fromScene(room, 0.04);
    const previous = scene.environment;
    scene.environment = target.texture;
    invalidate();
    room.dispose();
    generator.dispose();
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

function Form({ reduced }: { reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const material = useRef<THREE.MeshPhysicalMaterial>(null);
  const progress = useRef(0);
  const visible = useRef(true);
  const cold = new THREE.Color("#9ab7c5");
  const silver = new THREE.Color("#dce5e9");
  useEffect(() => {
    const scroll = () => {
      progress.current = Math.min(window.scrollY / window.innerHeight, 1.5);
    };
    const visibility = () => {
      visible.current = !document.hidden;
    };
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  useFrame((state, delta) => {
    if (!group.current || !visible.current) return;
    const p = reduced ? 0 : progress.current;
    const ease = 1 - Math.exp(-delta * 4);
    group.current.rotation.y = THREE.MathUtils.lerp(
      group.current.rotation.y,
      -0.45 + p * 2.3 + (reduced ? 0 : state.pointer.x * 0.12),
      ease,
    );
    group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, 0.4 + p * 0.65, ease);
    group.current.rotation.z =
      -0.35 + (reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.22) * 0.08);
    group.current.position.y = reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.55) * 0.08;
    material.current?.color.copy(silver).lerp(cold, Math.min(p, 1));
  });
  return (
    <group ref={group} scale={0.86}>
      <mesh>
        <torusKnotGeometry args={[1.55, 0.48, 256, 48, 2, 3]} />
        <meshPhysicalMaterial
          ref={material}
          color="#dce5e9"
          metalness={0.9}
          roughness={0.2}
          clearcoat={1}
          clearcoatRoughness={0.12}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -2.6, 0]}>
        <circleGeometry args={[2.8, 64]} />
        <meshBasicMaterial color="#080c10" transparent opacity={0.2} />
      </mesh>
    </group>
  );
}

export default function Sculpture() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return (
    <CanvasBoundary>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 8], fov: 39 }}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
        frameloop={reduced ? "demand" : "always"}
        aria-hidden="true"
      >
        <StudioEnvironment />
        <ambientLight intensity={0.8} />
        <directionalLight position={[2, 5, 4]} intensity={7} color="#f3f7ff" />
        <directionalLight position={[-4, 1, 2]} intensity={5} color="#8caebf" />
        <directionalLight position={[0, -3, -2]} intensity={4} color="#ffffff" />
        <Suspense fallback={null}>
          <Form reduced={reduced} />
        </Suspense>
      </Canvas>
    </CanvasBoundary>
  );
}
