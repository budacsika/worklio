import { type Metadata } from "next";
import { JobDetailPage } from "@/features/jobs/job-detail-page";

export const metadata: Metadata = { title: "Munkalap" };

export default async function Page({ params }: PageProps<"/admin/munkak/[jobId]">) {
  const { jobId } = await params;
  return <JobDetailPage jobId={jobId} />;
}
