import { Vec3 } from "cannon-es";
import type { Constraint } from "@/lib/cad/assemblyTypes";
import type { PhysicsRuntime } from "@/lib/cad/physicsEngine";

const axisMap = {
  x: new Vec3(1, 0, 0),
  y: new Vec3(0, 1, 0),
  z: new Vec3(0, 0, 1),
} as const;

function applySliderConstraint(runtime: PhysicsRuntime, constraint: Constraint) {
  const bodyA = runtime.bodies.get(constraint.partA);
  const bodyB = runtime.bodies.get(constraint.partB);
  if (!bodyA || !bodyB) return;

  const axis = axisMap[constraint.axis ?? "z"];
  const rel = bodyB.position.vsub(bodyA.position);
  const projectedDistance = rel.dot(axis);
  const projected = axis.scale(projectedDistance);
  const target = bodyA.position.vadd(projected);

  bodyB.position.copy(target);

  const velProjection = axis.scale(bodyB.velocity.dot(axis));
  bodyB.velocity.copy(velProjection);
}

export function applyPostStepConstraintCorrections(runtime: PhysicsRuntime, constraints: Constraint[]) {
  for (const constraint of constraints) {
    if (constraint.type === "slider") {
      applySliderConstraint(runtime, constraint);
    }
  }
}
