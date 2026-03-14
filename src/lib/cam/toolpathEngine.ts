import type { MachineType } from "@/types/platform";

export interface ToolpathInput {
  machineType: MachineType;
  feedRate: number;
  spindleRpm: number;
  depth: number;
  path2d: Array<[number, number]>;
}

export function generateGCode(input: ToolpathInput) {
  const lines = [
    "(Cloud CAD CAM Output)",
    `; machine=${input.machineType}`,
    "G21",
    "G90",
    `F${input.feedRate}`,
    `S${input.spindleRpm} M3`,
  ];

  for (const [index, [x, y]] of input.path2d.entries()) {
    const z = index === 0 ? 5 : -Math.abs(input.depth);
    lines.push(`G1 X${x.toFixed(3)} Y${y.toFixed(3)} Z${z.toFixed(3)}`);
  }

  lines.push("G0 Z10.000");
  lines.push("M5");
  lines.push("M30");
  return lines.join("\n");
}
