import { DrawingViewer } from "@/components/drawings/drawing-viewer";

export default async function DrawingPage({
  params,
}: {
  params: Promise<{ modelId: string }>;
}) {
  const { modelId } = await params;
  return <DrawingViewer modelId={modelId} />;
}
