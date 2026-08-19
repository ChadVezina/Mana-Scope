import type { CardRef } from "@/src/domain/types";

type SeedCard = Omit<CardRef, "oracleId" | "legalities"> & {
  oracleId?: string;
  legalities?: CardRef["legalities"];
};

const seeds: SeedCard[] = [
  { name: "Atraxa, Praetors' Voice", manaCost: "{G}{W}{U}{B}", manaValue: 4, colors: ["G", "W", "U", "B"], colorIdentity: ["G", "W", "U", "B"], typeLine: "Legendary Creature — Phyrexian Angel Horror", oracleText: "Flying, vigilance, deathtouch, lifelink\nAt the beginning of your end step, proliferate." },
  { name: "Sol Ring", manaCost: "{1}", manaValue: 1, colors: [], colorIdentity: [], typeLine: "Artifact", oracleText: "{T}: Add {C}{C}." },
  { name: "Arcane Signet", manaCost: "{2}", manaValue: 2, colors: [], colorIdentity: [], typeLine: "Artifact", oracleText: "{T}: Add one mana of any color in your commander's color identity." },
  { name: "Swords to Plowshares", manaCost: "{W}", manaValue: 1, colors: ["W"], colorIdentity: ["W"], typeLine: "Instant", oracleText: "Exile target creature. Its controller gains life equal to its power." },
  { name: "Rhystic Study", manaCost: "{2}{U}", manaValue: 3, colors: ["U"], colorIdentity: ["U"], typeLine: "Enchantment", oracleText: "Whenever an opponent casts a spell, you may draw a card unless that player pays {1}." },
  { name: "Teferi's Protection", manaCost: "{2}{W}", manaValue: 3, colors: ["W"], colorIdentity: ["W"], typeLine: "Instant", oracleText: "Until your next turn, your life total can't change and you gain protection from everything. All permanents you control phase out." },
  { name: "Heroic Intervention", manaCost: "{1}{G}", manaValue: 2, colors: ["G"], colorIdentity: ["G"], typeLine: "Instant", oracleText: "Permanents you control gain hexproof and indestructible until end of turn." },
  { name: "Cultivate", manaCost: "{2}{G}", manaValue: 3, colors: ["G"], colorIdentity: ["G"], typeLine: "Sorcery", oracleText: "Search your library for up to two basic land cards, reveal those cards, put one onto the battlefield tapped and the other into your hand, then shuffle." },
  { name: "Counterspell", manaCost: "{U}{U}", manaValue: 2, colors: ["U"], colorIdentity: ["U"], typeLine: "Instant", oracleText: "Counter target spell." },
  { name: "Demonic Tutor", manaCost: "{1}{B}", manaValue: 2, colors: ["B"], colorIdentity: ["B"], typeLine: "Sorcery", oracleText: "Search your library for a card, put that card into your hand, then shuffle." },
  { name: "Command Tower", manaValue: 0, colors: [], colorIdentity: [], typeLine: "Land", oracleText: "{T}: Add one mana of any color in your commander's color identity." },
  { name: "Forest", manaValue: 0, colors: [], colorIdentity: ["G"], typeLine: "Basic Land — Forest", oracleText: "({T}: Add {G}.)" },
  { name: "Island", manaValue: 0, colors: [], colorIdentity: ["U"], typeLine: "Basic Land — Island", oracleText: "({T}: Add {U}.)" },
  { name: "Plains", manaValue: 0, colors: [], colorIdentity: ["W"], typeLine: "Basic Land — Plains", oracleText: "({T}: Add {W}.)" },
  { name: "Swamp", manaValue: 0, colors: [], colorIdentity: ["B"], typeLine: "Basic Land — Swamp", oracleText: "({T}: Add {B}.)" },
  { name: "Mountain", manaValue: 0, colors: [], colorIdentity: ["R"], typeLine: "Basic Land — Mountain", oracleText: "({T}: Add {R}.)" },
  { name: "Sheoldred, the Apocalypse", manaCost: "{2}{B}{B}", manaValue: 4, colors: ["B"], colorIdentity: ["B"], typeLine: "Legendary Creature — Phyrexian Praetor", oracleText: "Deathtouch\nWhenever you draw a card, you gain 2 life. Whenever an opponent draws a card, they lose 2 life." },
  { name: "Go for the Throat", manaCost: "{1}{B}", manaValue: 2, colors: ["B"], colorIdentity: ["B"], typeLine: "Instant", oracleText: "Destroy target nonartifact creature." },
  { name: "Cut Down", manaCost: "{B}", manaValue: 1, colors: ["B"], colorIdentity: ["B"], typeLine: "Instant", oracleText: "Destroy target creature with total power and toughness 5 or less." },
  { name: "Duress", manaCost: "{B}", manaValue: 1, colors: ["B"], colorIdentity: ["B"], typeLine: "Sorcery", oracleText: "Target opponent reveals their hand. You choose a noncreature, nonland card from it. That player discards that card." },
];

function slug(value: string) {
  return value.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export const CARD_CATALOG: CardRef[] = seeds.map((card) => ({
  ...card,
  oracleId: card.oracleId ?? `seed-${slug(card.name)}`,
  legalities: card.legalities ?? {
    commander: card.name === "Atraxa, Praetors' Voice" || !/Sheoldred/.test(card.name) ? "legal" : "legal",
    standard: ["Sheoldred, the Apocalypse", "Go for the Throat", "Cut Down", "Duress", "Forest", "Island", "Plains", "Swamp", "Mountain"].includes(card.name) ? "legal" : "not_legal",
  },
}));

export const CARD_CATALOG_BY_NAME = new Map(
  CARD_CATALOG.map((card) => [card.name.toLocaleLowerCase(), card]),
);
