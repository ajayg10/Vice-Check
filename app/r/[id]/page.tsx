import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ReferralLogger from "@/components/ReferralLogger";
import { ResultHero } from "@/components/ResultView";
import { CHARACTERS, isCharacterId } from "@/lib/characters";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!isCharacterId(id)) return {};
  const c = CHARACTERS[id];
  const title = `I got ${c.name} on Vice Check`;
  return {
    title,
    description: `${c.tagline}. Which GTA 6 type are you?`,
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
    <section>
      <ReferralLogger refVariant={ref} from={from} />
      <h1 className="logo">VICE CHECK</h1>
      <p className="lead">Your friend took the quiz. This is what they got.</p>
      <ResultHero character={CHARACTERS[id]} kicker="Your friend is" />
      <a className="btn block" href={href}>
        Which one are you? Take the quiz
      </a>
    </section>
  );
}
