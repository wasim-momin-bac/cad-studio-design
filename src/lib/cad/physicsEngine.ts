import {
  Body,
  Box,
  Cylinder,
  DistanceConstraint,
  HingeConstraint,
  LockConstraint,
  Plane,
  Quaternion,
  Vec3,
  World,
  type Constraint as CannonConstraint,
} from "cannon-es";
import type { Axis, Constraint, Part } from "@/lib/cad/assemblyTypes";

export interface PhysicsRuntime {
  world: World;
  groundBody: Body;
  bodies: Map<string, Body>;
  constraints: Map<string, CannonConstraint>;
  running: boolean;
}

const axisVector: Record<Axis, Vec3> = {
  x: new Vec3(1, 0, 0),
  y: new Vec3(0, 1, 0),
  z: new Vec3(0, 0, 1),
};

function quaternionFromEuler(rotation: [number, number, number]) {
  const [x, y, z] = rotation;
  const q = new Quaternion();
  q.setFromEuler(x, y, z, "XYZ");
  return q;
}

function getBodyShape(part: Part) {
  if (part.libraryType === "shaft") {
    return new Cylinder(0.2, 0.2, 2.2, 16);
  }
  if (part.libraryType === "bearing") {
    return new Cylinder(0.45, 0.45, 0.4, 24);
  }
  return new Box(new Vec3(0.5, 0.5, 0.5));
}

export function createPhysicsRuntime(): PhysicsRuntime {
  const world = new World();
  world.gravity.set(0, -9.82, 0);
  (world.solver as { iterations?: number }).iterations = 12;

  const groundBody = new Body({ mass: 0, shape: new Plane() });
  groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  groundBody.position.set(0, -2.2, 0);
  world.addBody(groundBody);

  return {
    world,
    groundBody,
    bodies: new Map(),
    constraints: new Map(),
    running: false,
  };
}

export function resetWorld(runtime: PhysicsRuntime) {
  for (const constraint of runtime.constraints.values()) {
    runtime.world.removeConstraint(constraint);
  }
  runtime.constraints.clear();

  for (const body of runtime.bodies.values()) {
    runtime.world.removeBody(body);
  }
  runtime.bodies.clear();
}

export function rebuildBodies(runtime: PhysicsRuntime, parts: Part[]) {
  resetWorld(runtime);
  for (const part of parts) {
    const body = new Body({
      mass: part.mass,
      shape: getBodyShape(part),
      linearDamping: 0.06,
      angularDamping: 0.08,
    });
    body.position.set(part.position[0], part.position[1], part.position[2]);
    body.quaternion.copy(quaternionFromEuler(part.rotation));
    runtime.world.addBody(body);
    runtime.bodies.set(part.id, body);
  }
}

export function syncBodyFromPart(runtime: PhysicsRuntime, part: Part) {
  const body = runtime.bodies.get(part.id);
  if (!body) return;
  body.position.set(part.position[0], part.position[1], part.position[2]);
  body.quaternion.copy(quaternionFromEuler(part.rotation));
  body.velocity.set(0, 0, 0);
  body.angularVelocity.set(0, 0, 0);
}

export function applyMotorForDemo(runtime: PhysicsRuntime) {
  for (const constraint of runtime.constraints.values()) {
    if (constraint instanceof HingeConstraint) {
      constraint.enableMotor();
      constraint.setMotorSpeed(2.0);
      constraint.setMotorMaxForce(8);
    }
  }
}

export function rebuildConstraints(runtime: PhysicsRuntime, constraints: Constraint[]) {
  for (const active of runtime.constraints.values()) {
    runtime.world.removeConstraint(active);
  }
  runtime.constraints.clear();

  for (const rel of constraints) {
    const bodyA = runtime.bodies.get(rel.partA);
    const bodyB = runtime.bodies.get(rel.partB);
    if (!bodyA || !bodyB) continue;

    const axis = axisVector[rel.axis ?? "z"];
    let cannonConstraint: CannonConstraint | null = null;

    if (rel.type === "mate") {
      cannonConstraint = new LockConstraint(bodyA, bodyB, { maxForce: 1e6 });
    } else if (rel.type === "align") {
      cannonConstraint = new LockConstraint(bodyA, bodyB, { maxForce: 8e5 });
    } else if (rel.type === "distance") {
      const target = rel.distance ?? bodyA.position.distanceTo(bodyB.position);
      cannonConstraint = new DistanceConstraint(bodyA, bodyB, target, 1e5);
    } else if (rel.type === "revolute") {
      cannonConstraint = new HingeConstraint(bodyA, bodyB, {
        pivotA: new Vec3(0, 0, 0),
        pivotB: new Vec3(0, 0, 0),
        axisA: axis,
        axisB: axis,
        maxForce: 1e6,
      });
    }

    if (!cannonConstraint) continue;

    runtime.world.addConstraint(cannonConstraint);
    runtime.constraints.set(rel.id, cannonConstraint);
  }
}

export function stepWorld(runtime: PhysicsRuntime, dt: number) {
  runtime.world.step(1 / 120, dt, 3);
}
