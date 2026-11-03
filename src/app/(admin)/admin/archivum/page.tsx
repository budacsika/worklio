import { type Metadata } from "next";
import { ArchivePage } from "@/features/jobs/archive-page";

export const metadata: Metadata = { title: "Archívum" };

export default function Page() {
  return <ArchivePage />;
}
