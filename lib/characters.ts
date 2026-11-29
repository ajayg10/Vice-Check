// Fan-made archetypes. Not affiliated with Rockstar Games or Take-Two.

/**
 * Stable IDs. They appear in shared /r/[id] links, analytics events and the Redis character hash,
 * so never rename one: only add new IDs.
 */
export type CharacterId =
  // GTA VI (the original six)
  | "jason"
  | "lucia"
  | "getaway"
  | "influencer"
  | "hustler"
  | "gator"
  // San Andreas
  | "cj"
  | "bigsmoke"
  | "sweet"
  | "catalina"
  // Vice City
  | "tommy"
  | "lance"
  | "rosenberg"
  // GTA IV
  | "niko"
  | "roman"
  | "jacob"
  // GTA V
  | "michael"
  | "franklin"
  | "trevor"
  | "lester";

export type Game = "SA" | "VC" | "IV" | "V" | "VI";

export type Character = {
  id: CharacterId;
  name: string;
  game: Game;
  tagline: string;
  description: string;
  traits: string[];
  emoji: string;
  /** Two-stop gradient for the result card. */
  colors: [string, string];
};

export type GameInfo = {
  id: Game;
  /** Short badge text, e.g. "GTA SA". */
  badge: string;
  title: string;
  city: string;
  year: string;
  /** Original loading-screen tips (our own words). */
  tips: string[];
};

/** Chronological order: the roster, loading screens and dashboard list games this way. */
export const GAMES: Record<Game, GameInfo> = {
  SA: {
    id: "SA",
    badge: "GTA SA",
    title: "San Andreas",
    city: "Los Santos, 1992",
    year: "1992",
    tips: [
      "Tip: Family dinner is mandatory. The drive-by afterwards is optional.",
      "Tip: Anyone who orders that much food is hiding something.",
    ],
  },
  VC: {
    id: "VC",
    badge: "GTA VC",
    title: "Vice City",
    city: "Vice City, 1986",
    year: "1986",
    tips: [
      "Tip: Pastel suits hide sweat stains better than you would think.",
      "Tip: A nervous lawyer is still a lawyer. Keep him on speed dial.",
    ],
  },
  IV: {
    id: "IV",
    badge: "GTA IV",
    title: "Liberty City",
    city: "Liberty City, 2008",
    year: "2008",
    tips: [
      "Tip: When your cousin calls about bowling, the answer is always \"maybe later\".",
      "Tip: The American dream comes with a very small apartment.",
    ],
  },
  V: {
    id: "V",
    badge: "GTA V",
    title: "Los Santos",
    city: "Los Santos, 2013",
    year: "2013",
    tips: [
      "Tip: Therapy works better if you stop robbing banks between sessions.",
      "Tip: Every great job starts on a basement couch with six monitors.",
    ],
  },
  VI: {
    id: "VI",
    badge: "GTA VI",
    title: "Leonida",
    city: "Vice City, now",
    year: "Now",
    tips: [
      "Tip: Golden hour is between 6 and 7 PM. Plan your getaway around it.",
      "Tip: Every gator in Leonida has a name. Do not ask what it is.",
    ],
  },
};

export const GAME_ORDER: Game[] = ["SA", "VC", "IV", "V", "VI"];

export const CHARACTERS: Record<CharacterId, Character> = {
  jason: {
    id: "jason",
    name: "Jason",
    game: "VI",
    tagline: "Calm plan, loud ending",
    description:
      "You keep your head when the plan falls apart. Loyal to your crew, allergic to drama, and somehow always the one holding the bag.",
    traits: ["Loyal", "Steady", "Reluctant hero"],
    emoji: "🧢",
    colors: ["#ff8fab", "#7b5cff"],
  },
  lucia: {
    id: "lucia",
    name: "Lucia",
    game: "VI",
    tagline: "Second chances, first moves",
    description:
      "Sharp, fearless and three steps ahead. You walk into every room like you already own it, and you usually do by the end.",
    traits: ["Fearless", "Strategic", "Main character"],
    emoji: "💎",
    colors: ["#ff5fa2", "#9d4edd"],
  },
  getaway: {
    id: "getaway",
    name: "The Getaway Driver",
    game: "VI",
    tagline: "Engine running, no questions",
    description:
      "You don't do the job, you make sure everyone gets home. Fast hands, cool nerves, terrible playlist.",
    traits: ["Fast", "Unflappable", "Night owl"],
    emoji: "🏎️",
    colors: ["#ffa26b", "#c33cff"],
  },
  influencer: {
    id: "influencer",
    name: "The Beach Influencer",
    game: "VI",
    tagline: "If it isn't posted, it didn't happen",
    description:
      "Every heist is content to you. You know every rooftop with a sunset view and the exact angle that makes chaos look aesthetic.",
    traits: ["Viral", "Charming", "Always filming"],
    emoji: "🤳",
    colors: ["#ffb3c7", "#b15cff"],
  },
  hustler: {
    id: "hustler",
    name: "The Side Hustler",
    game: "VI",
    tagline: "Seven jobs, zero sleep",
    description:
      "Flipping cars, selling merch, running a group chat empire. Money never sleeps, and apparently neither do you.",
    traits: ["Ambitious", "Resourceful", "Caffeinated"],
    emoji: "💸",
    colors: ["#ff7eb6", "#6a4cff"],
  },
  gator: {
    id: "gator",
    name: "The Swamp Legend",
    game: "VI",
    tagline: "Florida made you, Florida fears you",
    description:
      "Airboats, gas station feasts and a pet gator with a name. Nobody knows your plan, including you, and it works every time.",
    traits: ["Chaotic", "Unbothered", "Local legend"],
    emoji: "🐊",
    colors: ["#e980fc", "#5b2bd6"],
  },

  cj: {
    id: "cj",
    name: "CJ",
    game: "SA",
    tagline: "Came back for a funeral, stayed for the block",
    description:
      "You left, life pulled you home, and now you're fixing everything one favour at a time. Family first, gym second, sleep somewhere after that.",
    traits: ["Loyal", "Grinder", "Family first"],
    emoji: "🚲",
    colors: ["#2f9e44", "#f2b705"],
  },
  bigsmoke: {
    id: "bigsmoke",
    name: "Big Smoke",
    game: "SA",
    tagline: "Big order, bigger secrets",
    description:
      "Everybody's favourite big brother with a philosophy for every situation. You talk smooth, eat well and always have a second plan nobody's seen yet.",
    traits: ["Smooth talker", "Hungry", "Plays the long game"],
    emoji: "🍔",
    colors: ["#f08c00", "#2b8a3e"],
  },
  sweet: {
    id: "sweet",
    name: "Sweet",
    game: "SA",
    tagline: "The neighbourhood comes first",
    description:
      "Old school to the bone. You keep the crew together, keep the rules straight and never let anyone forget where they came from.",
    traits: ["Principled", "Protective", "Old school"],
    emoji: "🏠",
    colors: ["#40c057", "#e67700"],
  },
  catalina: {
    id: "catalina",
    name: "Catalina",
    game: "SA",
    tagline: "Romance, robbery, same afternoon",
    description:
      "Intense, unpredictable and impossible to ignore. You go from sweet to scorched earth in one sentence, and somehow people still line up.",
    traits: ["Volatile", "Intense", "Zero chill"],
    emoji: "🌶️",
    colors: ["#ff922b", "#c92a2a"],
  },

  tommy: {
    id: "tommy",
    name: "Tommy Vercetti",
    game: "VC",
    tagline: "Walked out, bought the city",
    description:
      "Fifteen years away and you came back with a plan to own everything with a neon sign. Ambition in a loud shirt, and nobody gets in the way twice.",
    traits: ["Ambitious", "Ruthless", "Sharp dresser"],
    emoji: "🌴",
    colors: ["#ff2e88", "#00b3a4"],
  },
  lance: {
    id: "lance",
    name: "Lance Vance",
    game: "VC",
    tagline: "All style, demands respect",
    description:
      "White suit, fast mouth, big feelings. You want to be the main character so badly that you sometimes forget there's a job going on.",
    traits: ["Flashy", "Hot-headed", "Wants the credit"],
    emoji: "🕺",
    colors: ["#00c2c7", "#ff4fa3"],
  },
  rosenberg: {
    id: "rosenberg",
    name: "Ken Rosenberg",
    game: "VC",
    tagline: "Billing by the panic attack",
    description:
      "You know everyone, owe everyone and talk at a hundred words a minute when stressed, which is always. Somehow you still get your clients out.",
    traits: ["Nervous wreck", "Well connected", "Talks too much"],
    emoji: "💼",
    colors: ["#ff6ec7", "#2ec4b6"],
  },

  niko: {
    id: "niko",
    name: "Niko Bellic",
    game: "IV",
    tagline: "New city, same old ghosts",
    description:
      "You came for a fresh start and found the same trouble with taller buildings. Dry humour, a heavy past and a strict rule about who you trust.",
    traits: ["Weary", "Dry humour", "Haunted"],
    emoji: "🧥",
    colors: ["#5c6b7a", "#d9822b"],
  },
  roman: {
    id: "roman",
    name: "Roman Bellic",
    game: "IV",
    tagline: "Big dreams, small taxi company",
    description:
      "You oversell everything, especially your own life, but your heart is enormous. Every phone call is an invitation and every plan is \"the big one\".",
    traits: ["Optimist", "Exaggerates", "Big heart"],
    emoji: "🚕",
    colors: ["#3b5b7a", "#e0a030"],
  },
  jacob: {
    id: "jacob",
    name: "Little Jacob",
    game: "IV",
    tagline: "Few words, always shows up",
    description:
      "Unbothered, unhurried and the most reliable person in any group chat. You don't explain yourself; you just arrive exactly when it matters.",
    traits: ["Laid-back", "Reliable", "Man of few words"],
    emoji: "🎧",
    colors: ["#4f6d7a", "#c08a2e"],
  },

  michael: {
    id: "michael",
    name: "Michael De Santa",
    game: "V",
    tagline: "Retired, restless and in therapy",
    description:
      "You got the mansion, the pool and the quiet life, and you hate every second of it. One last job sounds healthier than another family dinner.",
    traits: ["Nostalgic", "Restless", "Movie buff"],
    emoji: "🎬",
    colors: ["#ff8c42", "#1b998b"],
  },
  franklin: {
    id: "franklin",
    name: "Franklin Clinton",
    game: "V",
    tagline: "From the block to the hills",
    description:
      "Young, cool-headed and done waiting for a break. You see the bigger picture, drive like it's personal and want a house with a view.",
    traits: ["Driven", "Cool-headed", "Car guy"],
    emoji: "🐕",
    colors: ["#2ec4b6", "#ff9f1c"],
  },
  trevor: {
    id: "trevor",
    name: "Trevor Philips",
    game: "V",
    tagline: "Chaos is a lifestyle, not a phase",
    description:
      "No filter, no plan, no brakes. You're the most honest person anyone knows and also the reason the group chat has a lawyer in it.",
    traits: ["Unhinged", "Brutally honest", "Weirdly loyal"],
    emoji: "💥",
    colors: ["#ff6b35", "#00a6a6"],
  },
  lester: {
    id: "lester",
    name: "Lester Crest",
    game: "V",
    tagline: "Plans the job from the couch",
    description:
      "The brains behind every crew. Six monitors, three backup plans and absolutely no desire to leave the house while it all happens.",
    traits: ["Mastermind", "Paranoid", "Tech wizard"],
    emoji: "🖥️",
    colors: ["#f7a072", "#0081a7"],
  },
};

export const CHARACTER_IDS = Object.keys(CHARACTERS) as CharacterId[];

export function isCharacterId(value: string): value is CharacterId {
  return Object.prototype.hasOwnProperty.call(CHARACTERS, value);
}

/** Characters grouped by game, in chronological order (for the roster and the dashboard). */
export function charactersByGame(): { game: GameInfo; characters: Character[] }[] {
  return GAME_ORDER.map((g) => ({ game: GAMES[g], characters: CHARACTER_IDS.map((id) => CHARACTERS[id]).filter((c) => c.game === g) }));
}
