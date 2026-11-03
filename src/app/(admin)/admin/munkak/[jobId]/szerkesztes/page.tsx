import { type Metadata } from "next";
import { EditJobPage } from "@/features/jobs/job-form";

export const metadata: Metadata = { title: "Munkalap szerkesztése" };

export default async function Page({ params }: PageProps<"/admin/munkak/[jobId]/szerkesztes">) {
  const { jobId } = await params;
  return <EditJobPage jobId={jobId} />;
}
