"use client";

import { useEffect } from "react";
import { EVENTS, isVariant } from "@/lib/experiment";
import { track } from "@/lib/track";
import { getVisitorId } from "@/lib/visitor";

/** Opening a shared link is a referred visit for the sharer's variant (deduplicated per visitor). */
export default function ReferralLogger({ refVariant, from }: { refVariant?: string; from?: string }) {
  useEffect(() => {
    if (!isVariant(refVariant) || !from || from === getVisitorId()) return;
    track(EVENTS.referredVisit, refVariant);
  }, [refVariant, from]);
  return null;
}
