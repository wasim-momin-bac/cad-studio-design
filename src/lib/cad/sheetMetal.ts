export interface BendRule {
  material: string;
  thickness: number;
  minRadius: number;
  kFactor: number;
}

export function calculateFlatLength(length: number, bendAngleDeg: number, bendRadius: number, kFactor: number, thickness: number) {
  const angleRad = (bendAngleDeg * Math.PI) / 180;
  const bendAllowance = angleRad * (bendRadius + kFactor * thickness);
  return length + bendAllowance;
}

export function validateBendRule(thickness: number, insideRadius: number, rule: BendRule) {
  return thickness <= rule.thickness && insideRadius >= rule.minRadius;
}
