// Level data for the timeline. app.js draws the chart from this; edit data here, not in index.html.
// id: fixed number used in saved marks and share links. Never change or reuse an id; give new entries the next free number.
// faction: "Alliance", "Horde" or "Contested". continent: "Eastern Kingdoms", "Kalimdor" or null (unknown).
// min/max: core levels, where all sources agree. lo/hi (optional): widest range any source gives; drawn dashed.
// location: where it is (for dungeons: where the entrance is), or null.
// wowhead: Wowhead WoW: Forever page: the zone page, or for dungeons the dungeon-journal page (bosses and loot), a list of
// [label, url] for several wings, or the dungeon's zone page when the journal has none. Only use /forever/ pages: Wowhead also has Classic and retail pages that differ.
// Zone links and zone continents checked against Wowhead Forever's zone data (its zone search results).
// Dungeon level sources: the original level chart, a leveling guide table and Blizzard's ranges. Blizzard's "25+" (Razorfen Downs) and "30+" (Uldaman) are left out: beta-access levels, not ranges.
// Sources: Blizzard's "Explore the New Dungeons of WoW: Forever" article for the 9 new dungeons; journal links from
// wowhead.com/forever/dungeon-journal; continents/locations of the original zones and dungeons from the classic world.
const ZONES = [
  { id: 1, name: "Dun Morogh", min: 1, max: 12, faction: "Alliance", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=1/dun-morogh" },
  { id: 2, name: "Zephras Isle", min: 1, max: 12, faction: "Contested", continent: null, location: "Skyborne starting zone", wowhead: "https://www.wowhead.com/forever/zone=16593/zephras-isle" },
  { id: 3, name: "Tirisfal Glades", min: 1, max: 12, faction: "Horde", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=85/tirisfal-glades" },
  { id: 4, name: "Teldrassil", min: 1, max: 11, faction: "Alliance", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=141/teldrassil" },
  { id: 5, name: "Elwynn Forest", min: 1, max: 10, faction: "Alliance", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=12/elwynn-forest" },
  { id: 6, name: "Durotar", min: 1, max: 10, faction: "Horde", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=14/durotar" },
  { id: 7, name: "Mulgore", min: 1, max: 10, faction: "Horde", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=215/mulgore" },
  { id: 8, name: "Westfall", min: 9, max: 18, faction: "Alliance", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=40/westfall" },
  { id: 9, name: "The Barrens", min: 10, max: 25, faction: "Horde", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=17/the-barrens" },
  { id: 10, name: "Silverpine Forest", min: 10, max: 20, faction: "Horde", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=130/silverpine-forest" },
  { id: 11, name: "Loch Modan", min: 10, max: 18, faction: "Alliance", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=38/loch-modan" },
  { id: 12, name: "Darkshore", min: 11, max: 19, faction: "Alliance", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=148/darkshore" },
  { id: 13, name: "Redridge Mountains", min: 15, max: 25, faction: "Alliance", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=44/redridge-mountains" },
  { id: 14, name: "Stonetalon Mountains", min: 15, max: 25, faction: "Contested", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=406/stonetalon-mountains" },
  { id: 15, name: "Duskwood", min: 18, max: 30, faction: "Alliance", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=10/duskwood" },
  { id: 16, name: "Ashenvale", min: 19, max: 30, faction: "Contested", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=331/ashenvale" },
  { id: 17, name: "Hillsbrad Foothills", min: 20, max: 31, faction: "Contested", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=267/hillsbrad-foothills" },
  { id: 18, name: "Wetlands", min: 20, max: 30, faction: "Contested", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=11/wetlands" },
  { id: 19, name: "Thousand Needles", min: 25, max: 35, faction: "Contested", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=400/thousand-needles" },
  { id: 20, name: "Alterac Mountains", min: 27, max: 39, faction: "Contested", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=36/alterac-mountains" },
  { id: 21, name: "Stranglethorn Vale", min: 30, max: 45, faction: "Contested", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=33/stranglethorn-vale" },
  { id: 22, name: "Arathi Highlands", min: 30, max: 40, faction: "Contested", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=45/arathi-highlands" },
  { id: 23, name: "Desolace", min: 30, max: 39, faction: "Contested", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=405/desolace" },
  { id: 24, name: "Badlands", min: 36, max: 45, faction: "Contested", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=3/badlands" },
  { id: 25, name: "Dustwallow Marsh", min: 36, max: 45, faction: "Contested", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=15/dustwallow-marsh" },
  { id: 26, name: "Riverglades", min: 36, max: 44, faction: "Contested", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=16591/riverglades" },
  { id: 27, name: "Swamp of Sorrows", min: 36, max: 43, faction: "Contested", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=8/swamp-of-sorrows" },
  { id: 28, name: "Tanaris", min: 40, max: 50, faction: "Contested", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=440/tanaris" },
  { id: 29, name: "The Hinterlands", min: 41, max: 60, faction: "Contested", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=47/the-hinterlands" },
  { id: 30, name: "Feralas", min: 41, max: 50, faction: "Contested", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=357/feralas" },
  { id: 31, name: "Azshara", min: 42, max: 55, faction: "Contested", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=16/azshara" },
  { id: 32, name: "Searing Gorge", min: 43, max: 52, faction: "Contested", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=51/searing-gorge" },
  { id: 33, name: "Blasted Lands", min: 46, max: 55, faction: "Contested", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=4/blasted-lands" },
  { id: 34, name: "Felwood", min: 47, max: 54, faction: "Contested", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=361/felwood" },
  { id: 35, name: "Un'Goro Crater", min: 48, max: 55, faction: "Contested", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=490/ungoro-crater" },
  { id: 36, name: "Deadwind Pass", min: 50, max: 60, faction: "Contested", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=41/deadwind-pass" },
  { id: 37, name: "Burning Steppes", min: 50, max: 59, faction: "Contested", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=46/burning-steppes" },
  { id: 38, name: "Western Plaguelands", min: 51, max: 57, faction: "Contested", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=28/western-plaguelands" },
  { id: 39, name: "Eastern Plaguelands", min: 54, max: 59, faction: "Contested", continent: "Eastern Kingdoms", location: null, wowhead: "https://www.wowhead.com/forever/zone=139/eastern-plaguelands" },
  { id: 40, name: "Winterspring", min: 55, max: 60, faction: "Contested", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=618/winterspring" },
  { id: 41, name: "Silithus", min: 55, max: 59, faction: "Contested", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=1377/silithus" },
  { id: 42, name: "Mount Hyjal", min: 59, max: 60, faction: "Contested", continent: "Kalimdor", location: null, wowhead: "https://www.wowhead.com/forever/zone=616/mount-hyjal" },
];

const DUNGEONS = [
  { id: 43, name: "The Hall of Thanes", min: 13, max: 18, lo: 13, hi: 20, faction: "Alliance", continent: "Eastern Kingdoms", location: "Dun Morogh (beneath Ironforge)", wowhead: "https://www.wowhead.com/forever/dungeon-journal/the-hall-of-thanes" },
  { id: 44, name: "Ragefire Chasm", min: 13, max: 18, faction: "Horde", continent: "Kalimdor", location: "Orgrimmar (Cleft of Shadow)", wowhead: "https://www.wowhead.com/forever/dungeon-journal/ragefire-chasm" },
  { id: 45, name: "Wailing Caverns", min: 15, max: 24, lo: 15, hi: 25, faction: "Contested", continent: "Kalimdor", location: "The Barrens", wowhead: "https://www.wowhead.com/forever/dungeon-journal/wailing-caverns" },
  { id: 46, name: "Ruins of Lordaeron", min: 15, max: 20, lo: 15, hi: 22, faction: "Horde", continent: "Eastern Kingdoms", location: "Tirisfal Glades (ruins above the Undercity)", wowhead: "https://www.wowhead.com/forever/dungeon-journal/ruins-of-lordaeron" },
  { id: 47, name: "The Deadmines", min: 18, max: 23, lo: 17, hi: 26, faction: "Contested", continent: "Eastern Kingdoms", location: "Westfall (Moonbrook)", wowhead: "https://www.wowhead.com/forever/dungeon-journal/the-deadmines" },
  { id: 48, name: "Shadowfang Keep", min: 22, max: 30, lo: 20, hi: 30, faction: "Contested", continent: "Eastern Kingdoms", location: "Silverpine Forest", wowhead: "https://www.wowhead.com/forever/dungeon-journal/shadowfang-keep" },
  { id: 49, name: "The Stockade", min: 24, max: 30, lo: 22, hi: 32, faction: "Alliance", continent: "Eastern Kingdoms", location: "Stormwind City", wowhead: "https://www.wowhead.com/forever/dungeon-journal/the-stockade" },
  { id: 50, name: "Blackfathom Deeps", min: 24, max: 32, faction: "Contested", continent: "Kalimdor", location: "Ashenvale (Zoram Strand)", wowhead: "https://www.wowhead.com/forever/dungeon-journal/blackfathom-deeps" },
  { id: 51, name: "Excavation Site: Wetlands", min: 26, max: 29, lo: 24, hi: 33, faction: "Contested", continent: "Eastern Kingdoms", location: "Wetlands (Whelgar's Excavation Site)", wowhead: "https://www.wowhead.com/forever/dungeon-journal/excavation-site-wetlands" },
  { id: 52, name: "Scarlet Monastery: Graveyard", min: 30, max: 38, lo: 28, hi: 38, faction: "Contested", continent: "Eastern Kingdoms", location: "Tirisfal Glades (Scarlet Monastery)", wowhead: "https://www.wowhead.com/forever/dungeon-journal/scarlet-monastery-graveyard" },
  { id: 53, name: "City of Dalaran", min: 28, max: 33, lo: 28, hi: 35, faction: "Contested", continent: "Eastern Kingdoms", location: "Alterac Mountains (through the sewers)", wowhead: "https://www.wowhead.com/forever/dungeon-journal/city-of-dalaran" },
  { id: 54, name: "Scarlet Monastery: Library", min: 33, max: 39, lo: 29, hi: 41, faction: "Contested", continent: "Eastern Kingdoms", location: "Tirisfal Glades (Scarlet Monastery)", wowhead: "https://www.wowhead.com/forever/dungeon-journal/scarlet-monastery-library" },
  { id: 55, name: "Gnomeregan", min: 29, max: 38, faction: "Contested", continent: "Eastern Kingdoms", location: "Dun Morogh", wowhead: "https://www.wowhead.com/forever/dungeon-journal/gnomeregan" },
  { id: 56, name: "Razorfen Kraul", min: 30, max: 38, lo: 29, hi: 40, faction: "Contested", continent: "Kalimdor", location: "The Barrens (south)", wowhead: "https://www.wowhead.com/forever/dungeon-journal/razorfen-kraul" },
  { id: 57, name: "Scarlet Monastery: Armory", min: 36, max: 42, lo: 32, hi: 44, faction: "Contested", continent: "Eastern Kingdoms", location: "Tirisfal Glades (Scarlet Monastery)", wowhead: "https://www.wowhead.com/forever/dungeon-journal/scarlet-monastery-armory" },
  { id: 58, name: "Scarlet Monastery: Cathedral", min: 38, max: 45, lo: 35, hi: 46, faction: "Contested", continent: "Eastern Kingdoms", location: "Tirisfal Glades (Scarlet Monastery)", wowhead: "https://www.wowhead.com/forever/dungeon-journal/scarlet-monastery-cathedral" },
  { id: 59, name: "The Drowned City", min: 35, max: 40, faction: "Contested", continent: "Eastern Kingdoms", location: "Off the Stranglethorn Vale coast, west of Grom'gol", wowhead: "https://www.wowhead.com/forever/zone=16550/the-drowned-city" },
  { id: 60, name: "Razorfen Downs", min: 40, max: 46, lo: 37, hi: 50, faction: "Contested", continent: "Kalimdor", location: "The Barrens (south)", wowhead: "https://www.wowhead.com/forever/dungeon-journal/razorfen-downs" },
  { id: 61, name: "Krol'dok Stronghold", min: 40, max: 45, faction: "Contested", continent: "Eastern Kingdoms", location: "Riverglades", wowhead: "https://www.wowhead.com/forever/zone=16842/kroldok-stronghold" },
  { id: 62, name: "Uldaman", min: 42, max: 51, lo: 41, hi: 52, faction: "Contested", continent: "Eastern Kingdoms", location: "Badlands", wowhead: "https://www.wowhead.com/forever/dungeon-journal/uldaman" },
  { id: 63, name: "Zul'Farrak", min: 44, max: 54, faction: "Contested", continent: "Kalimdor", location: "Tanaris", wowhead: "https://www.wowhead.com/forever/dungeon-journal/zulfarrak" },
  { id: 64, name: "Maraudon: Wicked Grotto", min: 46, max: 53, lo: 45, hi: 55, faction: "Contested", continent: "Kalimdor", location: "Desolace", wowhead: "https://www.wowhead.com/forever/dungeon-journal/maraudon" },
  { id: 65, name: "Maraudon: Foulspore Cavern", min: 46, max: 53, lo: 45, hi: 55, faction: "Contested", continent: "Kalimdor", location: "Desolace", wowhead: "https://www.wowhead.com/forever/dungeon-journal/maraudon" },
  { id: 66, name: "Maraudon: Earth Song Falls", min: 48, max: 55, lo: 46, hi: 57, faction: "Contested", continent: "Kalimdor", location: "Desolace", wowhead: "https://www.wowhead.com/forever/dungeon-journal/maraudon" },
  { id: 67, name: "Alcaz Prison", min: 48, max: 53, faction: "Contested", continent: "Kalimdor", location: "Dustwallow Marsh (Alcaz Island)", wowhead: "https://www.wowhead.com/forever/zone=16620/alcaz-prison" },
  { id: 68, name: "Temple of Atal'Hakkar (Sunken Temple)", min: 50, max: 60, faction: "Contested", continent: "Eastern Kingdoms", location: "Swamp of Sorrows", wowhead: "https://www.wowhead.com/forever/dungeon-journal/the-temple-of-atalhakkar" },
  { id: 69, name: "Blackrock Depths", min: 52, max: 60, faction: "Contested", continent: "Eastern Kingdoms", location: "Blackrock Mountain", wowhead: "https://www.wowhead.com/forever/dungeon-journal/blackrock-depths" },
  { id: 70, name: "Blackmaw Hold", min: 55, max: 60, faction: "Contested", continent: "Kalimdor", location: "Azshara", wowhead: "https://www.wowhead.com/forever/zone=16554/blackmaw-hold" },
  { id: 71, name: "Lower Blackrock Spire", min: 55, max: 60, faction: "Contested", continent: "Eastern Kingdoms", location: "Blackrock Mountain", wowhead: "https://www.wowhead.com/forever/dungeon-journal/lower-blackrock-spire" },
  { id: 72, name: "Shaper's Terrace", min: 58, max: 60, faction: "Contested", continent: "Kalimdor", location: "Un'Goro Crater (northern hills)", wowhead: "https://www.wowhead.com/forever/zone=16667/the-shapers-terrace" },
  { id: 73, name: "Upper Blackrock Spire", min: 59, max: 60, lo: 58, hi: 60, faction: "Contested", continent: "Eastern Kingdoms", location: "Blackrock Mountain", wowhead: "https://www.wowhead.com/forever/dungeon-journal/upper-blackrock-spire" },
  { id: 74, name: "Dire Maul", min: 58, max: 60, lo: 54, hi: 60, faction: "Contested", continent: "Kalimdor", location: "Feralas", wowhead: [["East", "https://www.wowhead.com/forever/dungeon-journal/dire-maul-east"], ["West", "https://www.wowhead.com/forever/dungeon-journal/dire-maul-west"], ["North", "https://www.wowhead.com/forever/dungeon-journal/dire-maul-north"]] },
  { id: 75, name: "Scholomance", min: 58, max: 60, faction: "Contested", continent: "Eastern Kingdoms", location: "Western Plaguelands (Caer Darrow)", wowhead: "https://www.wowhead.com/forever/dungeon-journal/scholomance" },
  { id: 76, name: "Stratholme", min: 58, max: 60, faction: "Contested", continent: "Eastern Kingdoms", location: "Eastern Plaguelands", wowhead: [["Undead side", "https://www.wowhead.com/forever/dungeon-journal/stratholme-undead"], ["Live side", "https://www.wowhead.com/forever/dungeon-journal/stratholme-live"]] },
];

if (typeof module !== "undefined") module.exports = { ZONES, DUNGEONS };
