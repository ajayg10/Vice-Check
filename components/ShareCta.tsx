"use client";

import { useState } from "react";
import type { Character } from "@/lib/characters";
import { EVENTS, type ShareChannel, type Variant } from "@/lib/experiment";
import { flushFlagsmithEvents } from "@/lib/flagsmith";
import { track } from "@/lib/track";
import { getVisitorId } from "@/lib/visitor";

function shareUrl(character: Character, variant: Variant, tracked: boolean): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  // Only links shared from inside the experiment carry the variant, so referrals are credited correctly.
  if (!tracked) return `${origin}/r/${character.id}`;
  const params = new URLSearchParams({ ref: variant, from: getVisitorId() });
  return `${origin}/r/${character.id}?${params}`;
}

/** The share copy is part of what's being tested, so each version has its own wording. */
function shareText(character: Character, variant: Variant): string {
  if (variant === "tag_friend") return `You're 100% ${character.name} ${character.emoji} and you know it. Prove me wrong:`;
  return `I got ${character.name} ${character.emoji} on Vice Check. Which GTA 6 type are you?`;
}

export default function ShareCta({ character, variant, tracked }: { character: Character; variant: Variant; tracked: boolean }) {
  const [toast, setToast] = useState("");
  const url = shareUrl(character, variant, tracked);
  const text = shareText(character, variant);
  const cardSrc = `/api/og?c=${character.id}`;
  const storySrc = `/api/og?c=${character.id}&format=story`;

  /** The conversion. Every share action counts once per visitor; the channel explains why a version wins. */
  function conversion(channel: ShareChannel) {
    if (!tracked) return;
    track(EVENTS.shareClicked, variant, { character: character.id, channel });
    flushFlagsmithEvents();
  }

  async function nativeShare(withCard: boolean) {
    conversion(withCard ? "card" : "native");
    try {
      if (withCard && navigator.canShare) {
        const blob = await (await fetch(storySrc)).blob();
        const file = new File([blob], `vice-check-${character.id}.png`, { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], text: `${text} ${url}` });
          return;
        }
      }
      if (navigator.share) {
        await navigator.share({ title: "Vice Check", text, url });
        return;
      }
      await copyLink(false);
    } catch {
      /* user closed the share sheet */
    }
  }

  async function copyLink(count = true) {
    if (count) conversion("copy");
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setToast("Link copied. Paste it anywhere.");
    } catch {
      setToast(url);
    }
  }

  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
  const x = `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;

  const buttons = (
    <div className="share-row">
      <a className="btn secondary" href={whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => conversion("whatsapp")}>
        WhatsApp
      </a>
      <a className="btn secondary" href={x} target="_blank" rel="noopener noreferrer" onClick={() => conversion("x")}>
        Post on X
      </a>
      <button className="btn secondary" onClick={() => void copyLink()}>
        Copy link
      </button>
    </div>
  );

  if (variant === "tag_friend") {
    return (
      <div className="card share">
        <h3>Tag a friend who&apos;s 100% {character.name} 👀</h3>
        <p className="sub">Send it to them. Bet they get the same result.</p>
        <button className="btn block" style={{ marginBottom: 10 }} onClick={() => void nativeShare(false)}>
          Send the challenge
        </button>
        {buttons}
        <p className="toast" role="status">{toast}</p>
      </div>
    );
  }

  if (variant === "ready_card") {
    return (
      <div className="card share">
        <h3>Your card is ready</h3>
        <p className="sub">Sized for your story. One tap and it&apos;s out.</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="share-card-img" src={cardSrc} alt={`Vice Check result card: ${character.name}`} />
        <button className="btn block" style={{ marginBottom: 10 }} onClick={() => void nativeShare(true)}>
          Share my card
        </button>
        {buttons}
        <a
          className="small"
          style={{ display: "inline-block", marginTop: 10 }}
          href={storySrc}
          download={`vice-check-${character.id}.png`}
          onClick={() => conversion("download")}
        >
          Download story image
        </a>
        <p className="toast" role="status">{toast}</p>
      </div>
    );
  }

  return (
    <div className="card share">
      <h3>Share your result</h3>
      <p className="sub">Let people know.</p>
      <button className="btn block" style={{ marginBottom: 10 }} onClick={() => void nativeShare(false)}>
        Share
      </button>
      {buttons}
      <p className="toast" role="status">{toast}</p>
    </div>
  );
}
