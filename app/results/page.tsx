import type { Metadata } from "next";
import ResultsDashboard from "@/components/ResultsDashboard";

export const metadata: Metadata = { title: "Vice Check · Experiment receipt" };

export default function ResultsPage() {
  return <ResultsDashboard />;
}
