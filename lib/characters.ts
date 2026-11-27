// Fan-made archetypes. Not affiliated with Rockstar Games or Take-Two.
export type CharacterId =
  | "jason"
  | "lucia"
  | "getaway"
  | "influencer"
  | "hustler"
  | "gator";

export type Character = {
  id: CharacterId;
  name: string;
  tagline: string;
  description: string;
  traits: string[];
  emoji: string;
  /** Two-stop gradient for the result card. */
  colors: [string, string];
};

export const CHARACTERS: Record<CharacterId, Character> = {
  jason: {
    id: "jason",
    name: "Jason",
    tagline: "Calm plan, loud ending",
    description:
      "You keep your head when the plan falls apart. Loyal to your crew, allergic to drama, and somehow always the one holding the bag.",
    traits: ["Loyal", "Steady", "Reluctant hero"],
    emoji: "🧢",
    colors: ["#ff7a59", "#7b2ff7"],
  },
  lucia: {
    id: "lucia",
    name: "Lucia",
    tagline: "Second chances, first moves",
    description:
      "Sharp, fearless and three steps ahead. You walk into every room like you already own it, and you usually do by the end.",
    traits: ["Fearless", "Strategic", "Main character"],
    emoji: "💎",
    colors: ["#ff3cac", "#2b86c5"],
  },
  getaway: {
    id: "getaway",
    name: "The Getaway Driver",
    tagline: "Engine running, no questions",
    description:
      "You don't do the job, you make sure everyone gets home. Fast hands, cool nerves, terrible playlist.",
    traits: ["Fast", "Unflappable", "Night owl"],
    emoji: "🏎️",
    colors: ["#f7971e", "#ffd200"],
  },
  influencer: {
    id: "influencer",
    name: "The Beach Influencer",
    tagline: "If it isn't posted, it didn't happen",
    description:
      "Every heist is content to you. You know every rooftop with a sunset view and the exact angle that makes chaos look aesthetic.",
    traits: ["Viral", "Charming", "Always filming"],
    emoji: "🤳",
    colors: ["#43e97b", "#38f9d7"],
  },
  hustler: {
    id: "hustler",
    name: "The Side Hustler",
    tagline: "Seven jobs, zero sleep",
    description:
      "Flipping cars, selling merch, running a group chat empire. Money never sleeps, and apparently neither do you.",
    traits: ["Ambitious", "Resourceful", "Caffeinated"],
    emoji: "💸",
    colors: ["#11998e", "#38ef7d"],
  },
  gator: {
    id: "gator",
    name: "The Swamp Legend",
    tagline: "Florida made you, Florida fears you",
    description:
      "Airboats, gas station feasts and a pet gator with a name. Nobody knows your plan, including you, and it works every time.",
    traits: ["Chaotic", "Unbothered", "Local legend"],
    emoji: "🐊",
    colors: ["#8e2de2", "#4a00e0"],
  },
};

export const CHARACTER_IDS = Object.keys(CHARACTERS) as CharacterId[];

export function isCharacterId(value: string): value is CharacterId {
  return value in CHARACTERS;
}
