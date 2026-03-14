export interface PrintPrepInput {
  overhangAngle: number;
  preferredLayerHeight: number;
  buildVolume: [number, number, number];
}

export function suggestPrintOrientation(input: PrintPrepInput) {
  const orientation: "xy-flat" | "xz-tilted" | "yz-tilted" = input.overhangAngle < 45 ? "xy-flat" : "xz-tilted";
  return {
    orientation,
    supportRecommended: input.overhangAngle > 50,
    layerHeight: input.preferredLayerHeight,
    buildVolume: input.buildVolume,
  };
}
