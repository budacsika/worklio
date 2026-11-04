import { type Metadata } from "next";
import { JobsPage } from "@/features/jobs/jobs-page";

export const metadata: Metadata = { title: "Munkalapok" };

export default function Page() {
  return <JobsPage />;
}
