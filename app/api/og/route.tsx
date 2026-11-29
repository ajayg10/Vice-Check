import { ImageResponse } from "next/og";
import { CHARACTERS, GAMES, isCharacterId } from "@/lib/characters";
import { imageFor, SLOTS } from "@/lib/images";

export const runtime = "edge";

/** Anton from Google Fonts (TTF, which the renderer needs). Falls back to the default font if it can't load. */
let anton: Promise<ArrayBuffer | null> | null = null;
function loadAnton(): Promise<ArrayBuffer | null> {
  anton ??= (async () => {
    try {
      const css = await (await fetch("https://fonts.googleapis.com/css2?family=Anton")).text();
      const url = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1];
      return url ? await (await fetch(url)).arrayBuffer() : null;
    } catch {
      return null;
    }
  })();
  return anton;
}

const SUNSET = "linear-gradient(160deg, #ff2e88 0%, #ff8a3d 40%, #7b3fe4 72%, #140a22 100%)";

/**
 * Result card image. Default 1200x630 (link previews); `?format=story` gives a 1080x1920
 * card sized for Instagram/WhatsApp stories (version C shares this one).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const params = url.searchParams;
  const id = params.get("c") ?? "";
  const story = params.get("format") === "story";
  const character = isCharacterId(id) ? CHARACTERS[id] : null;
  const [from, to] = character?.colors ?? ["#ff2e88", "#7b3fe4"];
  const game = character ? GAMES[character.game] : null;
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/^https?:\/\//, "");
  // The renderer reads PNG/JPEG, not WebP.
  const portraitPath = character ? imageFor(SLOTS.character(character.id), ["png", "jpg", "jpeg"]) : null;
  const portrait = portraitPath ? `${url.origin}${portraitPath}` : null;
  const font = await loadAnton();
  const display = font ? "Anton" : "sans-serif";
  const options = (width: number, height: number) => ({
    width,
    height,
    fonts: font ? [{ name: "Anton", data: font, weight: 400 as const, style: "normal" as const }] : undefined,
  });

  const badge = (size: number) =>
    game && (
      <div style={{ display: "flex", fontSize: size, fontWeight: 800, padding: "6px 16px", background: "#fff7ef", color: "#1a0820", transform: "skewX(-8deg)" }}>
        {game.badge} · {game.city}
      </div>
    );

  const art = (w: number, h: number, emojiSize: number) => (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: w,
        height: h,
        border: "6px solid #000",
        boxShadow: "14px 14px 0 #000",
        background: `linear-gradient(160deg, ${from}, ${to})`,
        fontSize: emojiSize,
        overflow: "hidden",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {portrait ? <img src={portrait} width={w} height={h} style={{ objectFit: "cover" }} alt="" /> : (character?.emoji ?? "★")}
    </div>
  );

  if (story) {
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "120px 90px", color: "#fff7ef", background: SUNSET, fontFamily: "sans-serif" }}>
          <div style={{ display: "flex", fontFamily: display, fontSize: 96, color: "#ffd23f", textShadow: "8px 8px 0 #000", transform: "rotate(-4deg)" }}>VICE CHECK</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {art(420, 525, 240)}
            <div style={{ display: "flex", marginTop: 64 }}>{badge(40)}</div>
            <div style={{ fontSize: 52, fontWeight: 700, marginTop: 28, opacity: 0.95 }}>I got</div>
            <div style={{ display: "flex", fontFamily: display, fontSize: 150, lineHeight: 1, textTransform: "uppercase", textShadow: "8px 8px 0 #000" }}>{character?.name ?? "?"}</div>
            <div style={{ fontSize: 54, fontWeight: 700, marginTop: 24 }}>{character?.tagline ?? ""}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 18, marginTop: 40 }}>
              {(character?.traits ?? []).map((t) => (
                <div key={t} style={{ display: "flex", fontSize: 38, fontWeight: 700, padding: "12px 24px", border: "4px solid #fff7ef", background: "rgba(0,0,0,0.35)" }}>
                  {t}
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 44 }}>
            <div style={{ display: "flex", fontFamily: display, fontSize: 64, color: "#4dff9a", textShadow: "6px 6px 0 #000" }}>MISSION PASSED</div>
            <div style={{ fontWeight: 800, marginTop: 10 }}>Which GTA character are you?</div>
            <div style={{ opacity: 0.9, marginTop: 10 }}>{site || "Take the quiz"}</div>
          </div>
        </div>
      ),
      options(1080, 1920),
    );
  }

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 56, padding: 64, color: "#fff7ef", background: SUNSET, fontFamily: "sans-serif" }}>
        {character && art(340, 425, 190)}
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontFamily: display, fontSize: 52, color: "#ffd23f", textShadow: "5px 5px 0 #000", transform: "rotate(-3deg)", marginBottom: 28 }}>VICE CHECK</div>
          {character ? (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex" }}>{badge(28)}</div>
              <div style={{ fontSize: 32, fontWeight: 700, marginTop: 18 }}>I got</div>
              <div style={{ display: "flex", fontFamily: display, fontSize: 96, lineHeight: 1, textTransform: "uppercase", textShadow: "6px 6px 0 #000" }}>{character.name}</div>
              <div style={{ fontSize: 36, fontWeight: 700, marginTop: 14 }}>{character.tagline}</div>
              <div style={{ fontSize: 26, marginTop: 24, opacity: 0.95 }}>{`${character.traits.join(" · ")} · Take the quiz`}</div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontFamily: display, fontSize: 100, lineHeight: 1, textTransform: "uppercase", textShadow: "6px 6px 0 #000" }}>Which GTA character are you?</div>
              <div style={{ fontSize: 32, fontWeight: 700, marginTop: 24 }}>12 questions · 20 characters · 1 verdict</div>
            </div>
          )}
        </div>
      </div>
    ),
    options(1200, 630),
  );
}
