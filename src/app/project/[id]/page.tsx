import { ProjectWorkspace } from "@/components/platform/ProjectWorkspace";

interface ProjectPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { id } = await params;
  return <ProjectWorkspace projectId={id} />;
}
