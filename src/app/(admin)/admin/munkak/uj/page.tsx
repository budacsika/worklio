import { type Metadata } from "next";
import { NewJobPage } from "@/features/jobs/job-form";

export const metadata: Metadata = { title: "Új munkalap" };

export default function Page() {
  return <NewJobPage />;
}
