import type { Metadata } from "next";
import ControlPanel from "@/components/ControlPanel";

export const metadata: Metadata = { title: "Vice Check · Control room", robots: { index: false } };

export default function ControlPage() {
  return <ControlPanel />;
}
