import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ReferralLogger from "@/components/ReferralLogger";
import { Backdrop, ResultHero } from "@/components/ResultView";
import { CHARACTERS, isCharacterId } from "@/lib/characters";
import { SLOTS } from "@/lib/images";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!isCharacterId(id)) return {};
  const c = CHARACTERS[id];
  const title = `I got ${c.name} on Vice Check`;
  return {
    title,
    description: `${c.tagline}. Which GTA character are you?`,
    openGraph: { title, description: c.tagline, images: [`/api/og?c=${id}`] },
    twitter: { card: "summary_large_image", title, images: [`/api/og?c=${id}`] },
  };
}

/** Landing page for a shared link. The quiz page credits the referral using ?ref and ?from. */
export default async function SharedResult({ params, searchParams }: Props) {
  const { id } = await params;
  if (!isCharacterId(id)) notFound();
  const query = new URLSearchParams();
  const { ref, from } = await searchParams;
  if (ref) query.set("ref", ref);
  if (from) query.set("from", from);
  const href = query.size ? `/?${query}` : "/";

  return (
    <section className="screen screen--shared">
      <Backdrop slot={SLOTS.passed} variant="passed" />
      <ReferralLogger refVariant={ref} from={from} />
      <h1 className="logo logo--small">
        <span className="logo-line">Vice</span> <span className="logo-line">Check</span>
      </h1>
      <p className="lead">Your friend took the quiz. This is what they got.</p>
      <ResultHero character={CHARACTERS[id]} kicker="Your friend is" />
      <a className="btn block btn-start" href={href}>
        Which one are you? Take the quiz
      </a>
    </section>
  );
}
