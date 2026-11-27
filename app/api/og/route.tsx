import { ImageResponse } from "next/og";
import { CHARACTERS, isCharacterId } from "@/lib/characters";

export const runtime = "edge";

/**
 * Result card image. Default 1200x630 (link previews); `?format=story` gives a 1080x1920
 * card sized for Instagram/WhatsApp stories (version C shares this one).
 */
export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const id = params.get("c") ?? "";
  const story = params.get("format") === "story";
  const character = isCharacterId(id) ? CHARACTERS[id] : null;
  const [from, to] = character?.colors ?? ["#ff3cac", "#2b86c5"];
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/^https?:\/\//, "");

  if (story) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "140px 90px",
            color: "white",
            background: `linear-gradient(160deg, ${from}, ${to})`,
            fontFamily: "sans-serif",
          }}
        >
          <div style={{ display: "flex", fontSize: 54, fontWeight: 900, letterSpacing: 4 }}>VICE CHECK</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 56, opacity: 0.9 }}>I got</div>
            <div style={{ fontSize: 150, fontWeight: 900, lineHeight: 1 }}>{character?.name ?? "?"}</div>
            <div style={{ fontSize: 58, fontWeight: 600, marginTop: 28 }}>{character?.tagline ?? ""}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 18, marginTop: 48 }}>
              {(character?.traits ?? []).map((t) => (
                <div key={t} style={{ display: "flex", fontSize: 40, padding: "14px 28px", borderRadius: 999, background: "rgba(0,0,0,0.25)" }}>
                  {t}
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 44 }}>
            <div style={{ fontWeight: 800 }}>Which GTA 6 type are you?</div>
            <div style={{ opacity: 0.85, marginTop: 10 }}>{site || "Take the quiz"}</div>
          </div>
        </div>
      ),
      { width: 1080, height: 1920 },
    );
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          color: "white",
          background: `linear-gradient(135deg, ${from}, ${to})`,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 34, fontWeight: 900, letterSpacing: 2, opacity: 0.9 }}>VICE CHECK</div>
        {character ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 34, opacity: 0.9 }}>I got</div>
            <div style={{ fontSize: 104, fontWeight: 900, lineHeight: 1.05 }}>{character.name}</div>
            <div style={{ fontSize: 40, fontWeight: 600, marginTop: 12 }}>{character.tagline}</div>
          </div>
        ) : (
          <div style={{ display: "flex", fontSize: 92, fontWeight: 900, lineHeight: 1.05 }}>Which GTA 6 type are you?</div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, opacity: 0.9 }}>
          <span>{character ? character.traits.join(" · ") : "8 questions · 1 verdict"}</span>
          <span>Take the quiz →</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
