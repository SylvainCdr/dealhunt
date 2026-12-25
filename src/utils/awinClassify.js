// Match only explicit evidence in a product title or brand, never a description.
const anime = ["The Circuit Wolf", "Wangan Midnight", "One Punch Man", "One Piece", "Naruto", "Dragon Ball", "Initial D", "Chainsaw Man",
  "Jujutsu Kaisen", "Tokyo Revengers", "Aggretsuko", "Demon Slayer", "Gundam",
  "My Hero Academia", "Attack on Titan", "Sailor Moon", "Bleach", "Spy x Family"];
const names = [...anime, "Star Wars", "Star Trek", "Harry Potter", "Minecraft",
  "Street Fighter", "Fortnite", "Halo", "Super Mario", "Sonic the Hedgehog",
  "Transformers", "Back to the Future", "Stranger Things", "Ghostbusters",
  "James Bond", "Jurassic Park", "Jurassic World", "Knight Rider", "Wacky Races",
  "Toy Story", "Godzilla", "Scooby Doo", "Teenage Mutant Ninja Turtles",
  "The Simpsons", "Peanuts", "Garfield", "The Flintstones", "The Jetsons",
  "The Munsters", "The Dukes of Hazzard", "The A Team", "Looney Tunes",
  "The Walking Dead", "John Wick", "The Godfather", "Top Gun", "Batman",
  "Superman", "Spider Man", "Iron Man", "Deadpool", "Captain America",
  "Avengers", "Hulk", "Black Panther", "Hot Wheels", "Matchbox", "Barbie",
  "Minions", "The Love Bug", "Beetlejuice", "Smokey and the Bandit",
  "The Fall Guy", "Rick and Morty", "American Pickers", "The Green Hornet",
  "Robocop", "Gremlins", "Killer Klowns from Outer Space", "The Wizard of Oz",
  "Starsky and Hutch", "The Nightmare Before Christmas", "Phineas and Ferb",
  "Twisted Metal", "Alice in Wonderland", "Space 1999", "Wall E", "Mad Max",
  "A Nightmare on Elm Street", "The Black Hole", "Lorcana", "Magic The Gathering", "Yu Gi Oh", "NeeDoh"];
const aliases = [
  ["Gone in 60 Seconds", /gone in (?:60 |sixty |60 sixty )seconds/],
  ["Pokémon", /pokemon/],
  ["Fast & Furious", /fast (?:and (?:the )?)?furious|2 fast 2 furious|fast x|furious 7|the fate of the furious|fast five|tokyo drift/],
  ["Batman", /batmobile|batwing|dark knight/],
  ["James Bond", /007 james bond|goldfinger|no time to die|thunderball/],
  ["Lilo & Stitch", /lilo and stitch|disney s stitch/],
  ["Cars", /disney (?:pixar )?cars|pixar s cars|lightning mcqueen|cars (?:2006|2 2011|3 2017) movie|tow mater/],
  ["SpongeBob", /spongebob(?: squarepants)?/],
  ["Marvel", /marvel/], ["DC Comics", /dc comics/],
  ["TMNT", /tmnt/],
];
const rules = [...names.map(n => [n, n.toLowerCase()]), ...aliases.map(([n,r]) => [n,r.source])]
  .map(([name,pattern]) => [name, new RegExp("\\b(?:" + pattern + ")\\b")]);
const merchantDefaults = {
  87779: "toys-collectibles", 122958: "toys-collectibles",
  124026: "toys-collectibles", 130509: "toys-collectibles",
  101221: "gaming-pc", 123234: "gaming-pc",
};
export const universes = ["gaming-pc","building-sets","tcg","anime-manga","toys-collectibles","unknown"];

export function classify({ title, merchant, brand = "" }) {
  const s = (title + " " + brand).normalize("NFKD").replace(/\p{M}/gu, "")
    .toLowerCase().replace(/&(?:amp;)?/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
  const franchises = [...new Set(rules.filter(([,r]) => r.test(s)).map(([n]) =>
    n === "TMNT" ? "Teenage Mutant Ninja Turtles" : n))];
  const result = (universe, evidence) => ({ universe, franchises, evidence });
  if (/\b(lego|mega bloks|mega construx|construction set|magnetic tiles|magnetic (?:\w+ ){0,4}blocks)\b/.test(s) ||
      (/\bbuilding (sets?|blocks?|bricks?)\b/.test(s) && !/\b(fidget|squishy)\b/.test(s)))
    return result("building-sets","construction");
  if (/\b(tcg|ccg|trading card game|booster (box|pack|bundle)|elite trainer box)\b/.test(s))
    return result("tcg","card-game");
  if (/\b(office chair|sofa chair|gaming (chair|desk|headset|mouse|keyboard|monitor)|mechanical keyboard|portable monitor|gamepad|video game console)\b/.test(s))
    return result("gaming-pc","hardware");
  if (franchises.some(n => anime.includes(n)) || /\b(manga|anime figure)\b/.test(s))
    return result("anime-manga","anime");
  if (/\b(diecast|die cast|diorama|toy|figure|figurine|plush|model car|hot wheels|funko pop|fidget)\b/.test(s))
    return result("toys-collectibles","collectible");
  return merchantDefaults[merchant] ? result(merchantDefaults[merchant],"merchant") : result("unknown","unknown");
}
