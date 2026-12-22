import { Suspense } from "react";
import { ResidenceExplorer } from "../../components/residences/explorer";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Residence explorer | Royal Estate",
};
export default function ResidencesPage() {
  return (
    <Suspense fallback={<main>Opening the residence explorer…</main>}>
      <ResidenceExplorer />
    </Suspense>
  );
}
