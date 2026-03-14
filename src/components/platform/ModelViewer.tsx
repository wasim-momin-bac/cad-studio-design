"use client";

import { Canvas } from "@react-three/fiber";
import { Environment, Grid, OrbitControls } from "@react-three/drei";
import { useMemo, useState } from "react";
import { CADViewer } from "@/components/cad/cad-viewer";
import type { FeatureNode, ModelPreviewSpec } from "@/lib/cad/parametricEngine";
import * as THREE from "three";

type PreviewMode = "auto" | "3d" | "lite-2d";

function PreviewPart({ spec }: { spec: ModelPreviewSpec }) {
  const length = Math.max(spec.length / 100, 0.2);
  const depth = Math.max(spec.depth / 100, 0.1);
  const width = Math.max(spec.width / 100, 0.1);
  const radius = Math.max(spec.radius / 100, 0.02);

  const baseGeometry = useMemo(() => new THREE.BoxGeometry(length, depth, width), [length, depth, width]);
  const bossGeometry = useMemo(() => new THREE.CylinderGeometry(radius, radius, depth * 0.9, 24), [radius, depth]);

  return (
    <group>
      <mesh geometry={baseGeometry} castShadow receiveShadow>
        <meshStandardMaterial color="#0ea5e9" metalness={0.4} roughness={0.45} />
      </mesh>
      <mesh geometry={bossGeometry} position={[0, 0, width * 0.32]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#0284c7" metalness={0.35} roughness={0.5} />
      </mesh>
    </group>
  );
}

interface ModelViewerProps {
  spec: ModelPreviewSpec;
  features: FeatureNode[];
}

export function ModelViewer({ spec, features }: ModelViewerProps) {
  const [previewMode, setPreviewMode] = useState<PreviewMode>("lite-2d");
  const supportsWebgl = useMemo(() => {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  }, []);
  const showLite2d = previewMode === "lite-2d" || !supportsWebgl;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm">
        <span className="font-medium text-slate-700">
          Preview Mode · {spec.length.toFixed(0)} x {spec.width.toFixed(0)} x {spec.depth.toFixed(0)} mm
        </span>
        <div className="inline-flex overflow-hidden rounded-md border border-slate-300">
          <button
            type="button"
            onClick={() => setPreviewMode("auto")}
            className={`px-2 py-1 ${previewMode === "auto" ? "bg-slate-900 text-white" : "bg-white text-slate-600 hover:bg-slate-100"}`}
          >
            Auto
          </button>
          <button
            type="button"
            disabled={!supportsWebgl}
            onClick={() => setPreviewMode("3d")}
            className={`px-2 py-1 ${previewMode === "3d" ? "bg-slate-900 text-white" : "bg-white text-slate-600 hover:bg-slate-100"} disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400`}
          >
            3D
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode("lite-2d")}
            className={`px-2 py-1 ${previewMode === "lite-2d" ? "bg-slate-900 text-white" : "bg-white text-slate-600 hover:bg-slate-100"}`}
          >
            Lite 2D
          </button>
        </div>
      </div>
      {showLite2d ? (
        <>
          <CADViewer />
          {!supportsWebgl ? <p className="text-xs text-slate-500">WebGL unavailable, using Lite 2D preview.</p> : null}
        </>
      ) : (
        <div className="h-[52vh] min-h-[360px] rounded-xl border border-slate-200 bg-slate-100 shadow-sm">
          <Canvas camera={{ position: [3, 2, 3], fov: 55 }} shadows>
            <ambientLight intensity={0.5} />
            <directionalLight position={[4, 6, 2]} intensity={1.2} castShadow />
            <PreviewPart spec={spec} />
            <Grid args={[20, 20]} cellColor="#94a3b8" sectionColor="#64748b" />
            <Environment preset="city" />
            <OrbitControls makeDefault />
          </Canvas>
        </div>
      )}
      <div className="rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-600 shadow-sm">
        Feature stack: {features.map((feature) => feature.type).join(" -> ") || "empty"}
      </div>
    </div>
  );
}
