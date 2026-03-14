import { runFeaPlaceholder, type FeaJobInput } from "@/lib/simulation/feaEngine";

self.onmessage = (event: MessageEvent<FeaJobInput>) => {
  const result = runFeaPlaceholder(event.data);
  self.postMessage(result);
};

export {};
