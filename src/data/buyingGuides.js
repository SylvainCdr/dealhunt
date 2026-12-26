export const buyingGuides = {
  "pokemon-elite-trainer-box": {
    title: "Pokémon Elite Trainer Box buying guide",
    description: "Compare sealed Pokémon Elite Trainer Boxes by set, language and contents, and learn how to spot digital codes and empty boxes.",
    intro: "An Elite Trainer Box is a good starting point if you want booster packs plus supplies for playing or storing cards. Start by choosing the expansion. Boxes with similar artwork can contain packs from different sets.",
    checks: [
      ["Verify the format", "Look for a sealed physical box. Search results can include empty packaging, digital redemption codes and individual accessories."],
      ["Compare the contents", "Check the pack count, promo card and accessories on the listing. Pokémon Center editions and standard retail editions can have different contents."],
      ["Work out the delivered price", "Add US shipping before comparing two listings. If you only want booster packs, compare the cost per pack with a booster bundle from the same expansion."],
    ],
    terms: ["elite trainer box"], topic: "Pokémon", collection: "pokemon", ebayQuery: "Pokemon Elite Trainer Box",
  },
  "one-piece-tcg-booster-box": {
    title: "One Piece TCG booster box buying guide",
    description: "Choose a One Piece Card Game booster box by set code, language and packaging, with US listings to check.",
    intro: "The One Piece Card Game labels expansions with set codes. Use the exact code as well as the expansion name when comparing listings, especially when artwork from the same arc appears on several products.",
    checks: [
      ["Match the set and language", "Use the code printed on the box and confirm the language in the description. English and Japanese listings can differ in pack or card counts."],
      ["Check that it is a sealed box", "A listing can advertise a single pack, an empty display or a spot in a box break. Confirm what will be shipped and look for clear photos of the packaging."],
      ["Compare like for like", "Divide the delivered price by the stated pack count only when the set and language match. A themed figure or starter deck serves a different purpose."],
    ],
    terms: ["booster box"], topic: "One Piece", collection: "one-piece", ebayQuery: "One Piece TCG booster box",
  },
  "lego-star-wars-sets": {
    title: "LEGO Star Wars set buying guide",
    description: "Compare LEGO Star Wars sets by set number, size, minifigures and condition before buying in the US.",
    intro: "Choose a set based on how you will use it. A compact play set is easier to handle, while a large display build needs shelf depth and space above it. Use the set number to find the exact edition.",
    checks: [
      ["Confirm it is a complete LEGO set", "Look for the official set number and check whether the listing includes the box, instructions, minifigures and all pieces. Compatible kits and loose parts often appear in the same search."],
      ["Measure your shelf", "Use the finished model dimensions, including any stand and protruding parts. The box dimensions tell you how it ships, while model dimensions tell you whether it fits."],
      ["Compare shipping and returns", "Large boxes can add significant shipping cost. If the packaging matters to you, check photos of the corners and how the seller plans to pack it."],
    ],
    terms: ["lego"], topic: "Star Wars", collection: "star-wars", ebayQuery: "LEGO Star Wars building set",
  },
  "diecast-model-car-scales": {
    title: "Diecast model car buying guide by scale",
    description: "Compare 1:18, 1:24, 1:43 and 1:64 diecast cars and choose a scale that fits your display and budget.",
    intro: "Choose a scale before shopping for a particular car or livery. A full-size 180-inch car becomes about 10 inches long at 1:18 and just under 3 inches at 1:64. The display case can take up more room than the model.",
    checks: [
      ["Check scale and dimensions", "Look for the scale in the listing and compare the stated model length with your shelf. Measure room for the base and case as well."],
      ["Confirm the finish and features", "Check the model year, paint or racing livery and whether the doors or hood open. Verify materials and features in the listing rather than inferring them from scale."],
      ["Check packaging and shipping", "A collector box and a loose model can have different values. Confirm which one is included and whether the merchant offers returns for transit damage."],
    ],
    terms: ["1:18", "1:24", "1:43", "1:64"], merchant: "87779", collection: "hot-wheels",
  },
  "gaming-desk-accessories": {
    title: "Gaming desk accessories buying guide",
    description: "Compare gaming mice, keyboards and setup accessories by desk space, connectivity and compatibility.",
    intro: "Start with desk measurements and your most common games. A compact keyboard frees up space for mouse movement, and a larger layout makes sense if you use the number pad daily.",
    checks: [
      ["Choose the layout and fit", "Confirm the keyboard uses the key layout you expect. For a mouse, compare its width and weight with a model you already find comfortable."],
      ["Check what connects to your setup", "Verify whether the accessory needs USB-A, USB-C, Bluetooth or a proprietary receiver. Check console compatibility and what comes in the box."],
      ["Budget for the whole setup", "Include any receiver, cable or adapter you need. If you are also buying a chair, confirm seat height relative to your desk and the cost of returning a large item."],
    ],
    terms: ["gaming"], merchant: "101221", ebayQuery: "PC gaming mouse keyboard",
  },
};

export const guideEntries = Object.entries(buyingGuides);

