export const shopSections = {
  tcg: { title: "Trading cards", description: "Shop sealed Pokémon and One Piece boxes, Magic decks and other trading card products from US sellers.", guides: ["pokemon-elite-trainer-box", "one-piece-tcg-booster-box"], collections: ["pokemon", "one-piece"] },
  "building-sets": { title: "Building sets", description: "Find LEGO Star Wars sets, brick builds and construction toys. Compare set numbers and contents before you buy.", guides: ["lego-star-wars-sets"], collections: ["star-wars"] },
  "anime-manga": { title: "Anime & manga", description: "Browse figures, model kits and manga by series, from One Piece to Gundam.", guides: ["one-piece-tcg-booster-box"], collections: ["one-piece", "initial-d"] },
  "gaming-pc": { title: "Gaming & PC", description: "Shop gaming mice, mechanical keyboards, headsets and desk gear. Check compatibility before you buy.", guides: ["gaming-desk-accessories"], collections: [] },
  "toys-collectibles": { title: "Toys & collectibles", description: "Explore Hot Wheels, diecast cars and display figures. Find the right scale, series or character.", guides: ["diecast-model-car-scales"], collections: ["hot-wheels", "fast-furious", "batman"] },
};

export const shopEntries = Object.entries(shopSections);

export const ebaySearches = {
  tcg: ["Pokemon Elite Trainer Box", "Pokemon sealed booster bundle", "Pokemon sealed booster box", "One Piece TCG booster box", "One Piece TCG starter deck", "Magic The Gathering commander deck sealed", "Disney Lorcana booster box sealed", "Yu Gi Oh sealed booster box"],
  "building-sets": ["LEGO Star Wars building set", "LEGO Technic set", "LEGO Speed Champions set", "LEGO Creator 3-in-1 set", "LEGO Minecraft building set", "LEGO Icons set"],
  "anime-manga": ["One Piece anime figure", "Dragon Ball SH Figuarts figure", "Naruto Banpresto figure", "Demon Slayer figure", "Gundam Bandai Gunpla kit", "One Piece manga volume set"],
  "gaming-pc": ["wireless gaming mouse", "mechanical gaming keyboard", "PC gaming headset", "Xbox wireless controller", "PlayStation DualSense controller", "Steam Deck dock"],
  "toys-collectibles": ["Hot Wheels premium diecast", "Matchbox collectors diecast", "Mini GT 1:64 diecast", "1:18 diecast car model", "Star Wars Black Series figure", "Marvel Legends action figure"],
};

export const excludedListing = /\b(?:digital code|online code|code card|code only|empty box|box break|proxy cards?|replica cards?|for parts)\b/i;

export const shopTopics = {
  "pokemon-elite-trainer-boxes": { parent: "tcg", title: "Pokémon Elite Trainer Boxes", description: "Find physical Pokémon Elite Trainer Boxes by expansion. Check the language, edition and number of packs before comparing US listings.", q: "pokemon elite trainer box", guide: "pokemon-elite-trainer-box" },
  "one-piece-booster-boxes": { parent: "tcg", title: "One Piece Card Game booster boxes", description: "Browse One Piece booster boxes by set code. Confirm the box is sealed and check the language before comparing prices.", q: "one piece booster box", guide: "one-piece-tcg-booster-box" },
  "lego-star-wars": { parent: "building-sets", title: "LEGO Star Wars sets", description: "Find LEGO Star Wars sets and compare the set number, minifigures and completed model dimensions.", q: "lego star wars", guide: "lego-star-wars-sets" },
  "hot-wheels-premium": { parent: "toys-collectibles", title: "Hot Wheels Premium diecast", description: "Browse Hot Wheels Premium listings. Check the series, livery and whether the listing includes a single car or a full assortment.", q: "hot wheels premium", guide: "diecast-model-car-scales" },
  "gaming-mice": { parent: "gaming-pc", title: "Gaming mice", description: "Find gaming mice for US setups. Compare weight, grip shape and whether a wireless receiver is included.", q: "gaming mouse", guide: "gaming-desk-accessories" },
  "mechanical-gaming-keyboards": { parent: "gaming-pc", title: "Mechanical gaming keyboards", description: "Browse mechanical keyboards. Compare layout, switch type and connection before choosing a keyboard for your desk.", q: "mechanical keyboard", guide: "gaming-desk-accessories" },
  "gundam-model-kits": { parent: "anime-manga", title: "Gundam model kits", description: "Find Gunpla kits from US sellers. Check the grade and scale on the box, and whether the seller includes a display stand.", q: "gundam", guide: null },
};

export const topicEntries = Object.entries(shopTopics);
