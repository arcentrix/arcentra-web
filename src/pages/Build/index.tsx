import { PageHeader } from "@/components/page-header";
import { PipelineWorkspace } from "@/components/build/pipeline-workspace";
export default function Build() {
  return (
    <section className="flex flex-1 flex-col gap-6 px-4 py-5 md:px-7 md:py-6">
      <PageHeader
        eyebrow="build / pipelines"
        title="Build"
        sub="Run repository pipelines, inspect agent execution, and follow live build output."
      />
      <PipelineWorkspace />
    </section>
  );
}
