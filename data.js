// Source(s): BotW game data dump (Actor/Recipe, Actor/GeneralParamList, Actor/ShopData) https://github.com/leoetlino/botw
//            Zelda Wiki Data:Armor/BotW https://zeldawiki.wiki/wiki/Data:Armor/BotW (+ per-item pages for prices)
//            BotW Armor Upgrade Tracker https://github.com/TheJaredWilcurt/botw-armor-upgrade-tracker
//            Zelda Dungeon scrape (2017) https://github.com/wenbu/botw-armor
const FAIRY_COSTS = [100, 500, 1000, 10000];
const CAT_ORDER = ["Rupees", "Minerals", "Monster parts", "Critters", "Plants", "Dragon parts", "Ancient parts", "Other"];
const CATEGORY = {
  "Amber": "Minerals", "Opal": "Minerals", "Topaz": "Minerals", "Ruby": "Minerals", "Sapphire": "Minerals", "Diamond": "Minerals", "Flint": "Minerals", "Luminous Stone": "Minerals",
  "Bokoblin Horn": "Monster parts", "Bokoblin Fang": "Monster parts", "Bokoblin Guts": "Monster parts", "Moblin Horn": "Monster parts", "Moblin Fang": "Monster parts", "Moblin Guts": "Monster parts", "Lizalfos Horn": "Monster parts", "Lizalfos Talon": "Monster parts", "Lizalfos Tail": "Monster parts", "Icy Lizalfos Tail": "Monster parts", "Red Lizalfos Tail": "Monster parts", "Yellow Lizalfos Tail": "Monster parts", "Lynel Horn": "Monster parts", "Lynel Hoof": "Monster parts", "Lynel Guts": "Monster parts", "Chuchu Jelly": "Monster parts", "White Chuchu Jelly": "Monster parts", "Red Chuchu Jelly": "Monster parts", "Yellow Chuchu Jelly": "Monster parts", "Keese Wing": "Monster parts", "Ice Keese Wing": "Monster parts", "Fire Keese Wing": "Monster parts", "Electric Keese Wing": "Monster parts", "Keese Eyeball": "Monster parts", "Octorok Tentacle": "Monster parts", "Octorok Eyeball": "Monster parts", "Octo Balloon": "Monster parts", "Molduga Fin": "Monster parts", "Molduga Guts": "Monster parts", "Hinox Toenail": "Monster parts", "Hinox Tooth": "Monster parts", "Hinox Guts": "Monster parts",
  "Fireproof Lizard": "Critters", "Hightail Lizard": "Critters", "Hot-Footed Frog": "Critters", "Smotherwing Butterfly": "Critters", "Energetic Rhino Beetle": "Critters", "Sunset Firefly": "Critters", "Sneaky River Snail": "Critters", "Hyrule Bass": "Critters", "Hearty Bass": "Critters", "Stealthfin Trout": "Critters",
  "Acorn": "Plants", "Voltfruit": "Plants", "Zapshroom": "Plants", "Sunshroom": "Plants", "Rushroom": "Plants", "Silent Shroom": "Plants", "Swift Carrot": "Plants", "Swift Violet": "Plants", "Warm Safflina": "Plants", "Blue Nightshade": "Plants", "Silent Princess": "Plants",
  "Dinraal's Scale": "Dragon parts", "Dinraal's Claw": "Dragon parts", "Shard of Dinraal's Fang": "Dragon parts", "Shard of Dinraal's Horn": "Dragon parts", "Naydra's Scale": "Dragon parts", "Naydra's Claw": "Dragon parts", "Shard of Naydra's Fang": "Dragon parts", "Shard of Naydra's Horn": "Dragon parts", "Farosh's Scale": "Dragon parts", "Farosh's Claw": "Dragon parts", "Shard of Farosh's Fang": "Dragon parts", "Shard of Farosh's Horn": "Dragon parts",
  "Ancient Screw": "Ancient parts", "Ancient Spring": "Ancient parts", "Ancient Gear": "Ancient parts", "Ancient Shaft": "Ancient parts", "Ancient Core": "Ancient parts", "Giant Ancient Core": "Ancient parts",
  "Star Fragment": "Other", "Courser Bee Honey": "Other"
};
// In-game inventory order ("sortKey" in ActorInfo.product, https://github.com/zeldamods/radar/blob/master/content/ActorInfo.product.json)
const SORT_KEY = {"Acorn": 31040, "Voltfruit": 31080, "Sunshroom": 31270, "Zapshroom": 31280, "Rushroom": 31290, "Silent Shroom": 31320, "Warm Safflina": 31460, "Swift Carrot": 31480, "Swift Violet": 31500, "Blue Nightshade": 31530, "Silent Princess": 31531, "Courser Bee Honey": 33090, "Hyrule Bass": 34010, "Hearty Bass": 34020, "Stealthfin Trout": 34080, "Sneaky River Snail": 34140, "Smotherwing Butterfly": 35040, "Energetic Rhino Beetle": 35110, "Sunset Firefly": 35120, "Hot-Footed Frog": 35130, "Hightail Lizard": 35150, "Fireproof Lizard": 35170, "Flint": 36020, "Amber": 36030, "Opal": 36040, "Luminous Stone": 36050, "Topaz": 36060, "Ruby": 36070, "Sapphire": 36080, "Diamond": 36090, "Star Fragment": 36100, "Bokoblin Horn": 37010, "Bokoblin Fang": 37011, "Bokoblin Guts": 37012, "Moblin Horn": 37020, "Moblin Fang": 37021, "Moblin Guts": 37022, "Lizalfos Horn": 37030, "Lizalfos Talon": 37031, "Lizalfos Tail": 37032, "Icy Lizalfos Tail": 37033, "Red Lizalfos Tail": 37034, "Yellow Lizalfos Tail": 37035, "Lynel Horn": 37050, "Lynel Hoof": 37051, "Lynel Guts": 37052, "Chuchu Jelly": 37060, "White Chuchu Jelly": 37061, "Red Chuchu Jelly": 37062, "Yellow Chuchu Jelly": 37063, "Keese Wing": 37070, "Ice Keese Wing": 37071, "Fire Keese Wing": 37072, "Electric Keese Wing": 37073, "Keese Eyeball": 37074, "Octorok Tentacle": 37080, "Octorok Eyeball": 37081, "Octo Balloon": 37082, "Molduga Fin": 37100, "Molduga Guts": 37101, "Hinox Toenail": 37110, "Hinox Tooth": 37111, "Hinox Guts": 37112, "Ancient Screw": 37120, "Ancient Spring": 37121, "Ancient Gear": 37122, "Ancient Shaft": 37123, "Ancient Core": 37124, "Giant Ancient Core": 37125, "Dinraal's Scale": 37130, "Dinraal's Claw": 37131, "Shard of Dinraal's Fang": 37132, "Shard of Dinraal's Horn": 37133, "Naydra's Scale": 37140, "Naydra's Claw": 37141, "Shard of Naydra's Fang": 37142, "Shard of Naydra's Horn": 37143, "Farosh's Scale": 37150, "Farosh's Claw": 37151, "Shard of Farosh's Fang": 37152, "Shard of Farosh's Horn": 37153};
const SETS = [
  { name: "Hylian Set", where: "Ventest Clothing Boutique (Hateno) or Enchanted (Kakariko)", pieces: [
    { name: "Hylian Hood", buy: {"Rupees": 60}, up: [ {"Bokoblin Horn": 5}, {"Bokoblin Horn": 8, "Bokoblin Fang": 5}, {"Bokoblin Fang": 10, "Bokoblin Guts": 5}, {"Bokoblin Guts": 15, "Amber": 15} ] },
    { name: "Hylian Tunic", buy: {"Rupees": 120}, up: [ {"Bokoblin Horn": 5}, {"Bokoblin Horn": 8, "Bokoblin Fang": 5}, {"Bokoblin Fang": 10, "Bokoblin Guts": 5}, {"Bokoblin Guts": 15, "Amber": 15} ] },
    { name: "Hylian Trousers", buy: {"Rupees": 90}, up: [ {"Bokoblin Horn": 5}, {"Bokoblin Horn": 8, "Bokoblin Fang": 5}, {"Bokoblin Fang": 10, "Bokoblin Guts": 5}, {"Bokoblin Guts": 15, "Amber": 15} ] },
  ]},
  { name: "Climbing Set", where: "Found in shrine chests", pieces: [
    { name: "Climber's Bandanna", buy: null, up: [ {"Keese Wing": 3, "Rushroom": 3}, {"Electric Keese Wing": 5, "Hightail Lizard": 5}, {"Ice Keese Wing": 5, "Hot-Footed Frog": 10}, {"Fire Keese Wing": 5, "Swift Violet": 15} ] },
    { name: "Climbing Gear", buy: null, up: [ {"Keese Wing": 3, "Rushroom": 3}, {"Electric Keese Wing": 5, "Hightail Lizard": 5}, {"Ice Keese Wing": 5, "Hot-Footed Frog": 10}, {"Fire Keese Wing": 5, "Swift Violet": 15} ] },
    { name: "Climbing Boots", buy: null, up: [ {"Keese Wing": 3, "Rushroom": 3}, {"Electric Keese Wing": 5, "Hightail Lizard": 5}, {"Ice Keese Wing": 5, "Hot-Footed Frog": 10}, {"Fire Keese Wing": 5, "Swift Violet": 15} ] },
  ]},
  { name: "Champion's Tunic", where: "Reward from Impa (Captured Memories)", pieces: [
    { name: "Champion's Tunic", buy: null, up: [ {"Silent Princess": 3}, {"Silent Princess": 3, "Shard of Farosh's Horn": 2}, {"Silent Princess": 3, "Shard of Naydra's Horn": 2}, {"Silent Princess": 10, "Shard of Dinraal's Horn": 2} ] },
  ]},
  { name: "Zora Set", where: "Zora's Domain area (gift, chest, Lynel Safari quest)", pieces: [
    { name: "Zora Helm", buy: null, up: [ {"Lizalfos Horn": 3}, {"Lizalfos Talon": 5, "Hyrule Bass": 5}, {"Lizalfos Tail": 5, "Hearty Bass": 5}, {"Lizalfos Tail": 10, "Opal": 15} ] },
    { name: "Zora Armor", buy: null, up: [ {"Lizalfos Horn": 3}, {"Lizalfos Talon": 5, "Hyrule Bass": 5}, {"Lizalfos Tail": 5, "Hearty Bass": 5}, {"Lizalfos Tail": 10, "Opal": 15} ] },
    { name: "Zora Greaves", buy: null, up: [ {"Lizalfos Horn": 3}, {"Lizalfos Talon": 5, "Hyrule Bass": 5}, {"Lizalfos Tail": 5, "Hearty Bass": 5}, {"Lizalfos Tail": 10, "Opal": 15} ] },
  ]},
  { name: "Rubber Set", where: "Found (Thunder Magnet quest, shrine chests)", pieces: [
    { name: "Rubber Helm", buy: null, up: [ {"Yellow Chuchu Jelly": 3}, {"Yellow Chuchu Jelly": 5, "Voltfruit": 5}, {"Zapshroom": 5, "Yellow Lizalfos Tail": 5}, {"Yellow Lizalfos Tail": 10, "Topaz": 10} ] },
    { name: "Rubber Armor", buy: null, up: [ {"Yellow Chuchu Jelly": 3}, {"Yellow Chuchu Jelly": 5, "Voltfruit": 5}, {"Zapshroom": 5, "Yellow Lizalfos Tail": 5}, {"Yellow Lizalfos Tail": 10, "Topaz": 10} ] },
    { name: "Rubber Tights", buy: null, up: [ {"Yellow Chuchu Jelly": 3}, {"Yellow Chuchu Jelly": 5, "Voltfruit": 5}, {"Zapshroom": 5, "Yellow Lizalfos Tail": 5}, {"Yellow Lizalfos Tail": 10, "Topaz": 10} ] },
  ]},
  { name: "Sand & Snow Boots", where: "Rewards from Bozai's side quests (Gerudo Town)", pieces: [
    { name: "Sand Boots", buy: null, up: [ {"Molduga Fin": 5, "Hightail Lizard": 10}, {"Molduga Fin": 10, "Swift Carrot": 10}, {"Molduga Guts": 2, "Rushroom": 15}, {"Molduga Guts": 4, "Swift Violet": 15} ] },
    { name: "Snow Boots", buy: null, up: [ {"Octorok Tentacle": 5, "Hightail Lizard": 10}, {"Octo Balloon": 5, "Swift Carrot": 10}, {"Octorok Eyeball": 5, "Rushroom": 15}, {"Naydra's Scale": 2, "Swift Violet": 15} ] },
  ]},
  { name: "Barbarian Set", where: "Found in the Lomei Labyrinths", pieces: [
    { name: "Barbarian Helm", buy: null, up: [ {"Lynel Horn": 1}, {"Lynel Horn": 3, "Lynel Hoof": 2}, {"Lynel Hoof": 4, "Lynel Guts": 1}, {"Lynel Guts": 2, "Shard of Dinraal's Horn": 1} ] },
    { name: "Barbarian Armor", buy: null, up: [ {"Lynel Horn": 1}, {"Lynel Horn": 3, "Lynel Hoof": 2}, {"Lynel Hoof": 4, "Lynel Guts": 1}, {"Lynel Guts": 2, "Shard of Farosh's Horn": 1} ] },
    { name: "Barbarian Leg Wraps", buy: null, up: [ {"Lynel Horn": 1}, {"Lynel Horn": 3, "Lynel Hoof": 2}, {"Lynel Hoof": 4, "Lynel Guts": 1}, {"Lynel Guts": 2, "Shard of Naydra's Horn": 1} ] },
  ]},
  { name: "Hero of the Wild Set", where: "Forgotten Temple chests (all 120 shrines)", pieces: [
    { name: "Cap of the Wild", buy: null, up: [ {"Acorn": 10, "Farosh's Scale": 2}, {"Courser Bee Honey": 5, "Farosh's Claw": 2}, {"Energetic Rhino Beetle": 5, "Shard of Farosh's Fang": 2}, {"Shard of Farosh's Horn": 2, "Star Fragment": 1} ] },
    { name: "Tunic of the Wild", buy: null, up: [ {"Acorn": 10, "Naydra's Scale": 2}, {"Courser Bee Honey": 5, "Naydra's Claw": 2}, {"Energetic Rhino Beetle": 5, "Shard of Naydra's Fang": 2}, {"Shard of Naydra's Horn": 2, "Star Fragment": 1} ] },
    { name: "Trousers of the Wild", buy: null, up: [ {"Acorn": 10, "Dinraal's Scale": 2}, {"Courser Bee Honey": 5, "Dinraal's Claw": 2}, {"Energetic Rhino Beetle": 5, "Shard of Dinraal's Fang": 2}, {"Shard of Dinraal's Horn": 2, "Star Fragment": 1} ] },
  ]},
  { name: "Soldier's Set", where: "Ventest Clothing Boutique (Hateno)", pieces: [
    { name: "Soldier's Helm", buy: {"Rupees": 180}, up: [ {"Chuchu Jelly": 5, "Bokoblin Guts": 3}, {"Keese Eyeball": 3, "Moblin Guts": 3}, {"Lizalfos Tail": 2, "Hinox Guts": 2}, {"Lynel Hoof": 2, "Lynel Guts": 2} ] },
    { name: "Soldier's Armor", buy: {"Rupees": 250}, up: [ {"Chuchu Jelly": 5, "Bokoblin Guts": 3}, {"Keese Eyeball": 3, "Moblin Guts": 3}, {"Lizalfos Tail": 3, "Hinox Guts": 1}, {"Lynel Hoof": 2, "Lynel Guts": 2} ] },
    { name: "Soldier's Greaves", buy: {"Rupees": 200}, up: [ {"Chuchu Jelly": 5, "Bokoblin Guts": 3}, {"Keese Eyeball": 3, "Moblin Guts": 3}, {"Lizalfos Tail": 3, "Hinox Guts": 1}, {"Lynel Hoof": 2, "Lynel Guts": 2} ] },
  ]},
  { name: "Stealth Set", where: "Enchanted (Kakariko Village)", pieces: [
    { name: "Stealth Mask", buy: {"Rupees": 500}, up: [ {"Blue Nightshade": 3}, {"Blue Nightshade": 5, "Sunset Firefly": 5}, {"Silent Shroom": 8, "Sneaky River Snail": 5}, {"Stealthfin Trout": 10, "Silent Princess": 5} ] },
    { name: "Stealth Chest Guard", buy: {"Rupees": 700}, up: [ {"Blue Nightshade": 3}, {"Blue Nightshade": 5, "Sunset Firefly": 5}, {"Silent Shroom": 8, "Sneaky River Snail": 5}, {"Stealthfin Trout": 10, "Silent Princess": 5} ] },
    { name: "Stealth Tights", buy: {"Rupees": 600}, up: [ {"Blue Nightshade": 3}, {"Blue Nightshade": 5, "Sunset Firefly": 5}, {"Silent Shroom": 8, "Sneaky River Snail": 5}, {"Stealthfin Trout": 10, "Silent Princess": 5} ] },
  ]},
  { name: "Snowquill Set", where: "Brazen Beak (Rito Village)", pieces: [
    { name: "Snowquill Headdress", buy: {"Rupees": 1000}, up: [ {"Red Chuchu Jelly": 3}, {"Red Chuchu Jelly": 5, "Warm Safflina": 3}, {"Fire Keese Wing": 8, "Sunshroom": 5}, {"Red Lizalfos Tail": 10, "Ruby": 5} ] },
    { name: "Snowquill Tunic", buy: {"Rupees": 600}, up: [ {"Red Chuchu Jelly": 3}, {"Red Chuchu Jelly": 5, "Warm Safflina": 3}, {"Fire Keese Wing": 8, "Sunshroom": 5}, {"Red Lizalfos Tail": 10, "Ruby": 5} ] },
    { name: "Snowquill Trousers", buy: {"Rupees": 550}, up: [ {"Red Chuchu Jelly": 3}, {"Red Chuchu Jelly": 5, "Warm Safflina": 3}, {"Fire Keese Wing": 8, "Sunshroom": 5}, {"Red Lizalfos Tail": 10, "Ruby": 5} ] },
  ]},
  { name: "Flamebreaker Set", where: "Ripped and Shredded (Goron City)", pieces: [
    { name: "Flamebreaker Helm", buy: {"Rupees": 2000}, up: [ {"Fireproof Lizard": 1, "Moblin Horn": 2}, {"Fireproof Lizard": 3, "Moblin Fang": 4}, {"Smotherwing Butterfly": 3, "Moblin Guts": 3}, {"Smotherwing Butterfly": 5, "Hinox Guts": 2} ] },
    { name: "Flamebreaker Armor", buy: {"Rupees": 600}, up: [ {"Fireproof Lizard": 1, "Moblin Horn": 2}, {"Fireproof Lizard": 3, "Moblin Fang": 4}, {"Smotherwing Butterfly": 3, "Moblin Guts": 3}, {"Smotherwing Butterfly": 5, "Hinox Guts": 2} ] },
    { name: "Flamebreaker Boots", buy: {"Rupees": 700}, up: [ {"Fireproof Lizard": 1, "Moblin Horn": 2}, {"Fireproof Lizard": 3, "Moblin Fang": 4}, {"Smotherwing Butterfly": 3, "Moblin Guts": 3}, {"Smotherwing Butterfly": 5, "Hinox Guts": 2} ] },
  ]},
  { name: "Desert Voe Set", where: "Gerudo Secret Club or Rhondson Armor Boutique (Tarrey Town)", pieces: [
    { name: "Desert Voe Headband", buy: {"Rupees": 450}, up: [ {"White Chuchu Jelly": 3}, {"White Chuchu Jelly": 5, "Ice Keese Wing": 3}, {"Ice Keese Wing": 8, "Icy Lizalfos Tail": 3}, {"Icy Lizalfos Tail": 10, "Sapphire": 5} ] },
    { name: "Desert Voe Spaulder", buy: {"Rupees": 1300}, up: [ {"White Chuchu Jelly": 3}, {"White Chuchu Jelly": 5, "Ice Keese Wing": 3}, {"Ice Keese Wing": 8, "Icy Lizalfos Tail": 3}, {"Icy Lizalfos Tail": 10, "Sapphire": 5} ] },
    { name: "Desert Voe Trousers", buy: {"Rupees": 650}, up: [ {"White Chuchu Jelly": 3}, {"White Chuchu Jelly": 5, "Ice Keese Wing": 3}, {"Ice Keese Wing": 8, "Icy Lizalfos Tail": 3}, {"Icy Lizalfos Tail": 10, "Sapphire": 5} ] },
  ]},
  { name: "Radiant Set", where: "Gerudo Secret Club (Gerudo Town)", pieces: [
    { name: "Radiant Mask", buy: {"Rupees": 800, "Luminous Stone": 3}, up: [ {"Luminous Stone": 5, "Bokoblin Guts": 3}, {"Luminous Stone": 8, "Moblin Guts": 3}, {"Luminous Stone": 10, "Molduga Guts": 2}, {"Luminous Stone": 20, "Lynel Guts": 1} ] },
    { name: "Radiant Shirt", buy: {"Rupees": 800, "Luminous Stone": 3}, up: [ {"Luminous Stone": 5, "Bokoblin Guts": 3}, {"Luminous Stone": 8, "Moblin Guts": 3}, {"Luminous Stone": 10, "Molduga Guts": 2}, {"Luminous Stone": 20, "Lynel Guts": 1} ] },
    { name: "Radiant Tights", buy: {"Rupees": 800, "Luminous Stone": 3}, up: [ {"Luminous Stone": 5, "Bokoblin Guts": 3}, {"Luminous Stone": 8, "Moblin Guts": 3}, {"Luminous Stone": 10, "Molduga Guts": 2}, {"Luminous Stone": 20, "Lynel Guts": 1} ] },
  ]},
  { name: "Gerudo Jewelry", where: "Starlight Memories (Gerudo Town jewelry shop)", pieces: [
    { name: "Amber Earrings", buy: {"Rupees": 100, "Amber": 10}, up: [ {"Amber": 5, "Flint": 3}, {"Amber": 10, "Flint": 3}, {"Amber": 20, "Flint": 3}, {"Amber": 30, "Flint": 3} ] },
    { name: "Opal Earrings", buy: {"Rupees": 200, "Opal": 8}, up: [ {"Opal": 5, "Flint": 3}, {"Opal": 8, "Flint": 3}, {"Opal": 16, "Flint": 3}, {"Opal": 20, "Flint": 3} ] },
    { name: "Topaz Earrings", buy: {"Rupees": 500, "Topaz": 5}, up: [ {"Topaz": 2, "Flint": 3}, {"Topaz": 4, "Flint": 3}, {"Topaz": 6, "Star Fragment": 1}, {"Topaz": 10, "Star Fragment": 1} ] },
    { name: "Ruby Circlet", buy: {"Rupees": 500, "Ruby": 3}, up: [ {"Ruby": 2, "Flint": 3}, {"Ruby": 4, "Flint": 3}, {"Ruby": 6, "Star Fragment": 1}, {"Ruby": 10, "Star Fragment": 1} ] },
    { name: "Sapphire Circlet", buy: {"Rupees": 800, "Sapphire": 3}, up: [ {"Sapphire": 2, "Flint": 3}, {"Sapphire": 4, "Flint": 3}, {"Sapphire": 6, "Star Fragment": 1}, {"Sapphire": 10, "Star Fragment": 1} ] },
    { name: "Diamond Circlet", buy: {"Rupees": 1500, "Diamond": 3}, up: [ {"Diamond": 2, "Flint": 3}, {"Diamond": 4, "Flint": 3}, {"Diamond": 6, "Star Fragment": 1}, {"Diamond": 10, "Star Fragment": 1} ] },
  ]},
  { name: "Ancient Set", where: "Akkala Ancient Tech Lab", pieces: [
    { name: "Ancient Helm", buy: {"Rupees": 2000, "Ancient Gear": 20, "Ancient Shaft": 5, "Ancient Core": 3}, up: [ {"Ancient Screw": 5, "Ancient Spring": 5}, {"Ancient Spring": 15, "Ancient Gear": 10}, {"Ancient Shaft": 15, "Ancient Core": 5}, {"Star Fragment": 1, "Giant Ancient Core": 2} ] },
    { name: "Ancient Cuirass", buy: {"Rupees": 2000, "Ancient Gear": 20, "Ancient Screw": 5, "Ancient Core": 3}, up: [ {"Ancient Screw": 5, "Ancient Spring": 5}, {"Ancient Spring": 15, "Ancient Gear": 10}, {"Ancient Shaft": 15, "Ancient Core": 5}, {"Star Fragment": 1, "Giant Ancient Core": 2} ] },
    { name: "Ancient Greaves", buy: {"Rupees": 2000, "Ancient Gear": 20, "Ancient Spring": 5, "Ancient Core": 3}, up: [ {"Ancient Screw": 5, "Ancient Spring": 5}, {"Ancient Spring": 15, "Ancient Gear": 10}, {"Ancient Shaft": 15, "Ancient Core": 5}, {"Star Fragment": 1, "Giant Ancient Core": 2} ] },
  ]},
  { name: "amiibo: Champions (Divine Helms)", where: "amiibo: Mipha / Revali / Daruk / Urbosa", pieces: [
    { name: "Vah Ruta Divine Helm", buy: null, up: [ {"Ancient Screw": 5, "Ancient Spring": 5}, {"Ancient Spring": 15, "Ancient Gear": 10}, {"Ancient Shaft": 15, "Ancient Core": 5}, {"Star Fragment": 1, "Giant Ancient Core": 2} ] },
    { name: "Vah Medoh Divine Helm", buy: null, up: [ {"Ancient Screw": 5, "Ancient Spring": 5}, {"Ancient Spring": 15, "Ancient Gear": 10}, {"Ancient Shaft": 15, "Ancient Core": 5}, {"Star Fragment": 1, "Giant Ancient Core": 2} ] },
    { name: "Vah Rudania Divine Helm", buy: null, up: [ {"Ancient Screw": 5, "Ancient Spring": 5}, {"Ancient Spring": 15, "Ancient Gear": 10}, {"Ancient Shaft": 15, "Ancient Core": 5}, {"Star Fragment": 1, "Giant Ancient Core": 2} ] },
    { name: "Vah Naboris Divine Helm", buy: null, up: [ {"Ancient Screw": 5, "Ancient Spring": 5}, {"Ancient Spring": 15, "Ancient Gear": 10}, {"Ancient Shaft": 15, "Ancient Core": 5}, {"Star Fragment": 1, "Giant Ancient Core": 2} ] },
  ]},
  { name: "amiibo: Sheik", where: "amiibo: Sheik", pieces: [
    { name: "Sheik's Mask", buy: null, up: [ {"Silent Princess": 1, "Star Fragment": 1}, {"Silent Princess": 2, "Star Fragment": 2}, {"Silent Princess": 3, "Star Fragment": 3}, {"Silent Princess": 4, "Star Fragment": 4} ] },
  ]},
  { name: "amiibo: The Legend of Zelda (Hero)", where: "amiibo: 8-Bit Link", pieces: [
    { name: "Cap of the Hero", buy: null, up: [ {"Ruby": 1, "Star Fragment": 1}, {"Ruby": 3, "Star Fragment": 1}, {"Ruby": 5, "Star Fragment": 1}, {"Ruby": 10, "Star Fragment": 1} ] },
    { name: "Tunic of the Hero", buy: null, up: [ {"Ruby": 1, "Star Fragment": 1}, {"Ruby": 3, "Star Fragment": 1}, {"Ruby": 5, "Star Fragment": 1}, {"Ruby": 10, "Star Fragment": 1} ] },
    { name: "Trousers of the Hero", buy: null, up: [ {"Ruby": 1, "Star Fragment": 1}, {"Ruby": 3, "Star Fragment": 1}, {"Ruby": 5, "Star Fragment": 1}, {"Ruby": 10, "Star Fragment": 1} ] },
  ]},
  { name: "amiibo: Ocarina of Time", where: "amiibo: Ocarina of Time Link", pieces: [
    { name: "Cap of Time", buy: null, up: [ {"Amber": 3, "Star Fragment": 1}, {"Amber": 5, "Star Fragment": 1}, {"Amber": 15, "Star Fragment": 1}, {"Amber": 30, "Star Fragment": 1} ] },
    { name: "Tunic of Time", buy: null, up: [ {"Amber": 3, "Star Fragment": 1}, {"Amber": 5, "Star Fragment": 1}, {"Amber": 15, "Star Fragment": 1}, {"Amber": 30, "Star Fragment": 1} ] },
    { name: "Trousers of Time", buy: null, up: [ {"Amber": 3, "Star Fragment": 1}, {"Amber": 5, "Star Fragment": 1}, {"Amber": 15, "Star Fragment": 1}, {"Amber": 30, "Star Fragment": 1} ] },
  ]},
  { name: "amiibo: Majora's Mask (Fierce Deity)", where: "amiibo: Majora's Mask Link", pieces: [
    { name: "Fierce Deity Mask", buy: null, up: [ {"Hinox Toenail": 5, "Dinraal's Scale": 1}, {"Hinox Tooth": 5, "Dinraal's Claw": 1}, {"Hinox Guts": 2, "Shard of Dinraal's Fang": 1}, {"Lynel Guts": 2, "Shard of Dinraal's Horn": 1} ] },
    { name: "Fierce Deity Armor", buy: null, up: [ {"Hinox Toenail": 5, "Naydra's Scale": 1}, {"Hinox Tooth": 5, "Naydra's Claw": 1}, {"Hinox Guts": 2, "Shard of Naydra's Fang": 1}, {"Lynel Guts": 2, "Shard of Naydra's Horn": 1} ] },
    { name: "Fierce Deity Boots", buy: null, up: [ {"Hinox Toenail": 5, "Farosh's Scale": 1}, {"Hinox Tooth": 5, "Farosh's Claw": 1}, {"Hinox Guts": 2, "Shard of Farosh's Fang": 1}, {"Lynel Guts": 2, "Shard of Farosh's Horn": 1} ] },
  ]},
  { name: "amiibo: The Wind Waker", where: "amiibo: Toon Link (Zelda or Smash series)", pieces: [
    { name: "Cap of the Wind", buy: null, up: [ {"Opal": 3, "Star Fragment": 1}, {"Opal": 5, "Star Fragment": 1}, {"Opal": 10, "Star Fragment": 1}, {"Opal": 20, "Star Fragment": 1} ] },
    { name: "Tunic of the Wind", buy: null, up: [ {"Opal": 3, "Star Fragment": 1}, {"Opal": 5, "Star Fragment": 1}, {"Opal": 10, "Star Fragment": 1}, {"Opal": 20, "Star Fragment": 1} ] },
    { name: "Trousers of the Wind", buy: null, up: [ {"Opal": 3, "Star Fragment": 1}, {"Opal": 5, "Star Fragment": 1}, {"Opal": 10, "Star Fragment": 1}, {"Opal": 20, "Star Fragment": 1} ] },
  ]},
  { name: "amiibo: Twilight Princess", where: "amiibo: Twilight Princess Link or Smash Bros. Link", pieces: [
    { name: "Cap of Twilight", buy: null, up: [ {"Topaz": 1, "Star Fragment": 1}, {"Topaz": 3, "Star Fragment": 1}, {"Topaz": 5, "Star Fragment": 1}, {"Topaz": 10, "Star Fragment": 1} ] },
    { name: "Tunic of Twilight", buy: null, up: [ {"Topaz": 1, "Star Fragment": 1}, {"Topaz": 3, "Star Fragment": 1}, {"Topaz": 5, "Star Fragment": 1}, {"Topaz": 10, "Star Fragment": 1} ] },
    { name: "Trousers of Twilight", buy: null, up: [ {"Topaz": 1, "Star Fragment": 1}, {"Topaz": 3, "Star Fragment": 1}, {"Topaz": 5, "Star Fragment": 1}, {"Topaz": 10, "Star Fragment": 1} ] },
  ]},
  { name: "amiibo: Skyward Sword", where: "amiibo: Skyward Sword Link", pieces: [
    { name: "Cap of the Sky", buy: null, up: [ {"Sapphire": 1, "Star Fragment": 1}, {"Sapphire": 3, "Star Fragment": 1}, {"Sapphire": 5, "Star Fragment": 1}, {"Sapphire": 10, "Star Fragment": 1} ] },
    { name: "Tunic of the Sky", buy: null, up: [ {"Sapphire": 1, "Star Fragment": 1}, {"Sapphire": 3, "Star Fragment": 1}, {"Sapphire": 5, "Star Fragment": 1}, {"Sapphire": 10, "Star Fragment": 1} ] },
    { name: "Trousers of the Sky", buy: null, up: [ {"Sapphire": 1, "Star Fragment": 1}, {"Sapphire": 3, "Star Fragment": 1}, {"Sapphire": 5, "Star Fragment": 1}, {"Sapphire": 10, "Star Fragment": 1} ] },
  ]},
];
