import { type Metadata } from "next";
import { ExternalSheetPage } from "@/features/external/external-sheet-page";

export const metadata: Metadata = {
  title: "Munkalap",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: PageProps<"/munkalap/[token]">) {
  const { token } = await params;
  return <ExternalSheetPage token={token} />;
}
