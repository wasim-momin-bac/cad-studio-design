import { OpenCascadeKernelAdapter } from "@/lib/cad/opencascadeKernel";

const kernel = new OpenCascadeKernelAdapter();

self.onmessage = async (event: MessageEvent<{ op: "extrude"; profileId: string; depth: number }>) => {
  if (event.data.op === "extrude") {
    const result = await kernel.extrude(event.data.profileId, event.data.depth);
    self.postMessage(result);
  }
};

export {};
