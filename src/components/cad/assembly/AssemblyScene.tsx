"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { applyPostStepConstraintCorrections } from "@/lib/cad/constraintSolver";
import { applyMotorForDemo, createPhysicsRuntime, rebuildBodies, rebuildConstraints, stepWorld } from "@/lib/cad/physicsEngine";
import type { Part, PartLibraryType } from "@/lib/cad/assemblyTypes";
import { useAssemblyStore } from "@/store/assemblyStore";

const geometryCache = new Map<PartLibraryType, THREE.BufferGeometry>();
const materialCache = new Map<PartLibraryType, THREE.Material>();

function createGeometry(type: PartLibraryType) {
  if (geometryCache.has(type)) {
    return geometryCache.get(type)!.clone();
  }
  const geometry =
    type === "shaft"
      ? new THREE.CylinderGeometry(0.2, 0.2, 2.2, 24)
      : type === "bearing"
        ? new THREE.CylinderGeometry(0.45, 0.45, 0.4, 32)
        : new THREE.BoxGeometry(1, 1, 1);
  if (type === "shaft" || type === "bearing") {
    geometry.rotateX(Math.PI / 2);
  }
  geometryCache.set(type, geometry);
  return geometry.clone();
}

function createMaterial(type: PartLibraryType) {
  if (!materialCache.has(type)) {
    const material = new THREE.MeshStandardMaterial({
      color: type === "shaft" ? "#f97316" : type === "bearing" ? "#64748b" : "#0ea5e9",
      metalness: type === "bearing" ? 0.75 : 0.35,
      roughness: type === "shaft" ? 0.35 : 0.55,
    });
    materialCache.set(type, material);
  }
  return materialCache.get(type)!;
}

function createMesh(part: Part) {
  const mesh = new THREE.Mesh(createGeometry(part.libraryType), createMaterial(part.libraryType));
  mesh.name = part.name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.position.set(part.position[0], part.position[1], part.position[2]);
  mesh.rotation.set(part.rotation[0], part.rotation[1], part.rotation[2]);
  return mesh;
}

function toTuple(vector: THREE.Vector3): Part["position"] {
  return [vector.x, vector.y, vector.z];
}

function rotationTuple(euler: THREE.Euler): Part["rotation"] {
  return [euler.x, euler.y, euler.z];
}

type PreviewMode = "auto" | "3d" | "lite-2d";

function partShapeStyle(part: Part) {
  if (part.libraryType === "shaft") {
    return { width: "122px", height: "26px", borderRadius: "999px" };
  }
  if (part.libraryType === "bearing") {
    return { width: "68px", height: "68px", borderRadius: "999px" };
  }
  return { width: "72px", height: "72px", borderRadius: "10px" };
}

function partPosition(part: Part) {
  const x = part.position[0] * 52;
  const y = part.position[1] * 46;
  const z = part.position[2] * 28;
  return {
    left: `calc(50% + ${x - z}px)`,
    top: `calc(55% - ${y + z * 0.45}px)`,
  };
}

export function AssemblyScene() {
  const [previewMode, setPreviewMode] = useState<PreviewMode>("lite-2d");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const orbitRef = useRef<OrbitControls | null>(null);
  const transformRef = useRef<TransformControls | null>(null);
  const animationRef = useRef<number | null>(null);
  const physicsIntervalRef = useRef<number | null>(null);

  const meshByPartRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const partByMeshUuidRef = useRef<Map<string, string>>(new Map());

  const physicsRuntime = useMemo(() => createPhysicsRuntime(), []);
  const supportsWebgl = useMemo(() => {
    if (typeof document === "undefined") return false;
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  }, []);
  const showLite2d = previewMode === "lite-2d" || !supportsWebgl;

  const {
    assembly,
    selectedPartId,
    simulationRunning,
    selectPart,
    updatePartTransform,
    setPartMesh,
  } = useAssemblyStore();

  useEffect(() => {
    if (!containerRef.current || !supportsWebgl || showLite2d) return;
    const containerElement = containerRef.current;
    const meshByPart = meshByPartRef.current;
    const partByMeshUuid = partByMeshUuidRef.current;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#e2e8f0");

    const camera = new THREE.PerspectiveCamera(
      60,
      containerElement.clientWidth / Math.max(containerElement.clientHeight, 1),
      0.1,
      1000,
    );
    camera.position.set(4, 4, 6);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(containerElement.clientWidth, containerElement.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerElement.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight("#ffffff", 0.55);
    const dir = new THREE.DirectionalLight("#ffffff", 1.1);
    dir.position.set(6, 8, 3);
    dir.castShadow = true;
    scene.add(ambient, dir);

    const grid = new THREE.GridHelper(24, 24, "#94a3b8", "#cbd5e1");
    scene.add(grid);

    const orbit = new OrbitControls(camera, renderer.domElement);
    orbit.enableDamping = true;
    orbit.dampingFactor = 0.08;

    const transformControls = new TransformControls(camera, renderer.domElement);
    transformControls.setMode("translate");
    transformControls.size = 0.7;
    transformControls.addEventListener("dragging-changed", (event) => {
      orbit.enabled = !event.value;
    });
    transformControls.addEventListener("objectChange", () => {
      const attached = transformControls.object as THREE.Mesh | null;
      if (!attached) return;
      const partId = partByMeshUuid.get(attached.uuid);
      if (!partId) return;
      updatePartTransform(partId, toTuple(attached.position), rotationTuple(attached.rotation));
    });
    scene.add(transformControls as unknown as THREE.Object3D);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onClick = (event: MouseEvent) => {
      if (simulationRunning) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObjects([...meshByPart.values()], false);
      if (!intersects.length) return;
      const mesh = intersects[0].object as THREE.Mesh;
      const partId = partByMeshUuid.get(mesh.uuid);
      if (!partId) return;
      selectPart(partId);
    };

    const onResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = Math.max(containerRef.current.clientHeight, 1);
      cameraRef.current.aspect = width / height;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(width, height);
    };

    renderer.domElement.addEventListener("click", onClick);
    window.addEventListener("resize", onResize);

    sceneRef.current = scene;
    cameraRef.current = camera;
    rendererRef.current = renderer;
    orbitRef.current = orbit;
    transformRef.current = transformControls;

    const renderLoop = () => {
      if (simulationRunning) {
        for (const [partId, body] of physicsRuntime.bodies.entries()) {
          const mesh = meshByPartRef.current.get(partId);
          if (!mesh) continue;
          mesh.position.set(body.position.x, body.position.y, body.position.z);
          mesh.quaternion.set(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w);
        }
      }

      orbit.update();
      renderer.render(scene, camera);
      animationRef.current = window.requestAnimationFrame(renderLoop);
    };
    animationRef.current = window.requestAnimationFrame(renderLoop);

    return () => {
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("click", onClick);
      if (animationRef.current) window.cancelAnimationFrame(animationRef.current);
      if (physicsIntervalRef.current) window.clearInterval(physicsIntervalRef.current);
      orbit.dispose();
      transformControls.dispose();
      renderer.dispose();
      containerElement.removeChild(renderer.domElement);
      meshByPart.clear();
      partByMeshUuid.clear();
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      orbitRef.current = null;
      transformRef.current = null;
    };
  }, [physicsRuntime, selectPart, showLite2d, simulationRunning, supportsWebgl, updatePartTransform]);

  useEffect(() => {
    if (!sceneRef.current) return;

    const knownIds = new Set<string>();
    for (const part of assembly.parts) {
      knownIds.add(part.id);
      let mesh = meshByPartRef.current.get(part.id);
      if (!mesh) {
        mesh = createMesh(part);
        mesh.userData.partId = part.id;
        sceneRef.current.add(mesh);
        meshByPartRef.current.set(part.id, mesh);
        partByMeshUuidRef.current.set(mesh.uuid, part.id);
        setPartMesh(part.id, mesh);
      }
      if (!simulationRunning) {
        mesh.position.set(part.position[0], part.position[1], part.position[2]);
        mesh.rotation.set(part.rotation[0], part.rotation[1], part.rotation[2]);
      }
    }

    for (const [partId, mesh] of meshByPartRef.current.entries()) {
      if (knownIds.has(partId)) continue;
      sceneRef.current.remove(mesh);
      partByMeshUuidRef.current.delete(mesh.uuid);
      meshByPartRef.current.delete(partId);
      setPartMesh(partId, null);
    }
  }, [assembly.parts, setPartMesh, simulationRunning]);

  useEffect(() => {
    if (!transformRef.current) return;
    const mesh = selectedPartId ? meshByPartRef.current.get(selectedPartId) : undefined;
    if (!mesh || simulationRunning) {
      transformRef.current.detach();
      return;
    }
    transformRef.current.attach(mesh);
  }, [selectedPartId, simulationRunning]);

  useEffect(() => {
    if (!simulationRunning) {
      if (physicsIntervalRef.current) {
        window.clearInterval(physicsIntervalRef.current);
        physicsIntervalRef.current = null;
      }
      for (const [partId, body] of physicsRuntime.bodies.entries()) {
        const q = new THREE.Quaternion(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w);
        const e = new THREE.Euler().setFromQuaternion(q, "XYZ");
        updatePartTransform(partId, [body.position.x, body.position.y, body.position.z], [e.x, e.y, e.z]);
      }
      return;
    }

    rebuildBodies(physicsRuntime, assembly.parts);
    rebuildConstraints(physicsRuntime, assembly.constraints);
    applyMotorForDemo(physicsRuntime);

    physicsIntervalRef.current = window.setInterval(() => {
      stepWorld(physicsRuntime, 1 / 120);
      applyPostStepConstraintCorrections(physicsRuntime, assembly.constraints);
    }, 1000 / 120);

    return () => {
      if (physicsIntervalRef.current) {
        window.clearInterval(physicsIntervalRef.current);
        physicsIntervalRef.current = null;
      }
    };
  }, [assembly.constraints, assembly.parts, physicsRuntime, simulationRunning, updatePartTransform]);

  const sortedParts = useMemo(
    () => [...assembly.parts].sort((a, b) => a.position[2] - b.position[2] || a.position[1] - b.position[1]),
    [assembly.parts],
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm">
        <span className="font-medium text-slate-700">Preview Mode</span>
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
        <div className="relative h-[68vh] min-h-[420px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-sm">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,#bfdbfe_0,transparent_35%),radial-gradient(circle_at_85%_14%,#ddd6fe_0,transparent_28%)]" />
          <div className="absolute inset-x-0 bottom-6 mx-auto h-5/12 w-[94%] rounded-[50%] bg-slate-200/70 blur-sm" />
          <div className="absolute inset-0">
            {sortedParts.map((part) => {
              const selected = selectedPartId === part.id;
              return (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => selectPart(part.id)}
                  className="absolute -translate-x-1/2 -translate-y-1/2 text-left"
                  style={partPosition(part)}
                >
                  <div
                    className={`relative border-2 transition ${selected ? "border-amber-500 bg-amber-300/50" : "border-slate-700 bg-slate-800/30"}`}
                    style={partShapeStyle(part)}
                  >
                    <div className="absolute inset-0 rounded-[inherit] bg-gradient-to-br from-white/35 via-transparent to-slate-900/25" />
                  </div>
                  <div className="mt-1 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 shadow">
                    {part.name} | {part.libraryType}
                  </div>
                </button>
              );
            })}
          </div>
          {sortedParts.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-slate-500">
              No assembly parts yet. Add shaft, bearing, or block to start.
            </div>
          ) : null}
        </div>
      ) : (
        <div ref={containerRef} className="h-[68vh] min-h-[420px] w-full rounded-xl border border-slate-200 bg-slate-100 shadow-sm" />
      )}
      {!supportsWebgl ? (
        <p className="text-xs text-slate-500">WebGL is unavailable, so Lite 2D Preview mode is active.</p>
      ) : null}
    </div>
  );
}
