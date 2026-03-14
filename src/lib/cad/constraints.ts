import {
  Body,
  DistanceConstraint,
  HingeConstraint,
  LockConstraint,
  Quaternion,
  Vec3,
  type Constraint,
} from "cannon-es";
import type { AssemblyConstraint } from "@/types/cad";

function vec(x: number, y: number, z: number) {
  return new Vec3(x, y, z);
}

export function applyBodyTransform(
  body: Body,
  position: { x: number; y: number; z: number },
  rotation: { x: number; y: number; z: number },
) {
  body.position.set(position.x, position.y, position.z);
  body.quaternion.setFromEuler(rotation.x, rotation.y, rotation.z, "XYZ");
}

export function buildConstraint(
  relation: AssemblyConstraint,
  partABody: Body,
  partBBody: Body,
): Constraint | null {
  if (relation.type === "mate") {
    return new LockConstraint(partABody, partBBody);
  }

  if (relation.type === "align") {
    return new DistanceConstraint(partABody, partBBody, 0, 1e6);
  }

  if (relation.type === "revolute") {
    return new HingeConstraint(partABody, partBBody, {
      pivotA: vec(0, 0, 0),
      pivotB: vec(0, 0, 0),
      axisA: vec(0, 1, 0),
      axisB: vec(0, 1, 0),
    });
  }

  return null;
}

export function quaternionToEuler(q: Quaternion) {
  const x = q.x;
  const y = q.y;
  const z = q.z;
  const w = q.w;

  const sinrCosp = 2 * (w * x + y * z);
  const cosrCosp = 1 - 2 * (x * x + y * y);
  const roll = Math.atan2(sinrCosp, cosrCosp);

  const sinp = 2 * (w * y - z * x);
  const pitch = Math.abs(sinp) >= 1 ? Math.sign(sinp) * (Math.PI / 2) : Math.asin(sinp);

  const sinyCosp = 2 * (w * z + x * y);
  const cosyCosp = 1 - 2 * (y * y + z * z);
  const yaw = Math.atan2(sinyCosp, cosyCosp);

  return { x: roll, y: pitch, z: yaw };
}
