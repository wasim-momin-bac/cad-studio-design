export interface KernelMeshData {
  vertices: number[];
  normals: number[];
  indices: number[];
}

export interface KernelResult {
  brepId: string;
  mesh: KernelMeshData;
}

export class OpenCascadeKernelAdapter {
  private initialized = false;

  async init() {
    // Placeholder hook: load OpenCascade.js WASM/module here.
    this.initialized = true;
  }

  async extrude(profileId: string, depth: number): Promise<KernelResult> {
    if (!this.initialized) await this.init();
    return {
      brepId: `extrude:${profileId}:${depth}`,
      mesh: {
        vertices: [-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0, -0.5, -0.5, depth, 0.5, -0.5, depth],
        normals: [],
        indices: [0, 1, 2, 0, 2, 3],
      },
    };
  }

  async booleanUnion(a: string, b: string): Promise<KernelResult> {
    if (!this.initialized) await this.init();
    return {
      brepId: `union:${a}:${b}`,
      mesh: {
        vertices: [],
        normals: [],
        indices: [],
      },
    };
  }
}
