// All 38 Sabi trivia niches grouped into 6 clear clusters (browser-safe, zero zod).

export type SabiClusterId = "naija" | "pop" | "world" | "knowledge" | "sports" | "special";

export type SabiNiche = {
  id: SabiNicheId;
  name: string;
  short: string;
  cluster: SabiClusterId;
};

export const SABI_CLUSTERS: ReadonlyArray<{ id: SabiClusterId; name: string }> = [
  { id: "naija", name: "Naija & Africa" },
  { id: "pop", name: "Pop Culture & Nerd" },
  { id: "world", name: "World & Lifestyle" },
  { id: "knowledge", name: "Knowledge & Science" },
  { id: "sports", name: "Sports Deep-Dive" },
  { id: "special", name: "Special Packs" },
];

export const SABI_NICHES = [
  // Naija & Africa (7)
  { id: "ng_states", name: "Nigerian States & Capitals", short: "NG States", cluster: "naija" },
  { id: "ng_history", name: "Nigerian History", short: "NG History", cluster: "naija" },
  { id: "afrobeats", name: "Afrobeats & Naija Music", short: "Afrobeats", cluster: "naija" },
  { id: "nollywood", name: "Nollywood & Cinema", short: "Nollywood", cluster: "naija" },
  { id: "ng_slang", name: "Naija Slang & Culture", short: "Naija Culture", cluster: "naija" },
  { id: "af_food", name: "African Food & Cooking", short: "African Food", cluster: "naija" },
  {
    id: "af_football",
    name: "AFCON & African Football",
    short: "African Football",
    cluster: "naija",
  },
  // Pop Culture & Nerd (7)
  { id: "anime", name: "Anime & Manga", short: "Anime", cluster: "pop" },
  { id: "gaming", name: "Video Games", short: "Gaming", cluster: "pop" },
  { id: "movies", name: "Movies & Film", short: "Movies", cluster: "pop" },
  { id: "tv", name: "TV Shows & Sitcoms", short: "TV Shows", cluster: "pop" },
  { id: "comics", name: "Comics & Superheroes", short: "Comics", cluster: "pop" },
  { id: "music", name: "Global Music", short: "Music", cluster: "pop" },
  { id: "internet", name: "Internet & Memes", short: "Internet", cluster: "pop" },
  // World & Lifestyle (7)
  { id: "geography", name: "World Geography", short: "Geography", cluster: "world" },
  { id: "flags_capitals", name: "Capitals & Flags", short: "Flags & Capitals", cluster: "world" },
  { id: "cooking", name: "World Cooking & Cuisine", short: "Cooking", cluster: "world" },
  { id: "landmarks", name: "Landmarks & Wonders", short: "Landmarks", cluster: "world" },
  { id: "languages", name: "Languages & Words", short: "Languages", cluster: "world" },
  { id: "cars", name: "Cars & Vehicles", short: "Cars", cluster: "world" },
  { id: "brands", name: "Fashion & Global Brands", short: "Brands", cluster: "world" },
  // Knowledge & Science (9)
  { id: "science", name: "General Science", short: "Science", cluster: "knowledge" },
  { id: "space", name: "Space & Astronomy", short: "Space", cluster: "knowledge" },
  { id: "animals", name: "Animals & Nature", short: "Animals", cluster: "knowledge" },
  { id: "medicine", name: "Human Body & Medicine", short: "Medicine", cluster: "knowledge" },
  { id: "tech", name: "Tech, Coding & AI", short: "Tech & AI", cluster: "knowledge" },
  { id: "history", name: "World History", short: "History", cluster: "knowledge" },
  { id: "mythology", name: "Mythology & Folklore", short: "Mythology", cluster: "knowledge" },
  { id: "literature", name: "Literature & Books", short: "Books", cluster: "knowledge" },
  { id: "business", name: "Business & Finance", short: "Business", cluster: "knowledge" },
  // Sports Deep-Dive (5)
  { id: "football", name: "World Football (Soccer)", short: "Football", cluster: "sports" },
  { id: "basketball", name: "Basketball & NBA", short: "NBA", cluster: "sports" },
  { id: "motorsport", name: "F1 & Motorsport", short: "F1", cluster: "sports" },
  { id: "combat_sports", name: "Boxing & MMA", short: "Combat", cluster: "sports" },
  { id: "olympics", name: "Olympics & Athletics", short: "Olympics", cluster: "sports" },
  // Special Packs (3)
  { id: "kids_easy", name: "Casual & Easy Warmup", short: "Casual Easy", cluster: "special" },
  { id: "riddles", name: "Brain Teasers & Riddles", short: "Riddles", cluster: "special" },
  { id: "chains", name: "Chain (Name Anything)", short: "Chains", cluster: "special" },
] as const;

export type SabiNicheId = (typeof SABI_NICHES)[number]["id"];

export const SABI_NICHE_IDS: readonly SabiNicheId[] = SABI_NICHES.map((n) => n.id);

export const NAIJA_NICHE_IDS: readonly SabiNicheId[] = SABI_NICHES.filter(
  (n) => n.cluster === "naija",
).map((n) => n.id);

const NICHE_MAP = new Map<string, (typeof SABI_NICHES)[number]>(SABI_NICHES.map((n) => [n.id, n]));

export function nicheInfo(id: string): {
  id: string;
  name: string;
  short: string;
  cluster: SabiClusterId;
} {
  const found = NICHE_MAP.get(id);
  if (found) return found;
  return {
    id,
    name: id === "custom" ? "Custom Pack" : id,
    short: id === "custom" ? "Custom" : id,
    cluster: "special",
  };
}
