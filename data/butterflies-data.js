/*
  The butterflies in the "Counting butterflies" story.

  group: 0 recorded at Hooke, 1 expected, 2 possible, 3 lost from Dorset, 4 one to hope for.
  change: long-term change in England in per cent, from the UK Butterfly Monitoring Scheme's 2025 country tables;
  clear: whether that change is statistically significant; since: the year the series starts.
  months: the first and last month it's usually on the wing in Dorset, for the 22 recorded or expected.
  span: typical wingspan in millimetres, used only to draw them at believable sizes.
  frame: x, y, width and height on assets/projects/butterflies/swarm.webp. The Essex skipper has no portrait.
*/
window.HOOKE_BUTTERFLIES = [
  { id: "meadow-brown", name: "Meadow brown", group: 0, months: [6, 8], change: -2, clear: false, since: 1976, span: 52, frame: [3, 31, 314, 173] },
  { id: "peacock", name: "Peacock", group: 0, months: [3, 10], change: 0, clear: false, since: 1976, span: 66, frame: [323, 34, 314, 167] },
  { id: "small-tortoiseshell", name: "Small tortoiseshell", group: 0, months: [3, 10], change: -88, clear: true, since: 1976, span: 52, frame: [643, 34, 314, 168] },
  { id: "comma", name: "Comma", group: 0, months: [3, 10], change: 178, clear: true, since: 1976, span: 52, frame: [963, 25, 314, 185] },
  { id: "gatekeeper", name: "Gatekeeper", group: 0, months: [7, 8], change: -38, clear: true, since: 1976, span: 43, frame: [1283, 28, 314, 180] },
  { id: "green-veined-white", name: "Green-veined white", group: 0, months: [4, 9], change: -27, clear: true, since: 1976, span: 50, frame: [1603, 38, 314, 160] },
  { id: "marbled-white", name: "Marbled white", group: 0, months: [6, 8], change: 77, clear: true, since: 1976, span: 56, frame: [3, 275, 314, 158] },
  { id: "small-copper", name: "Small copper", group: 0, months: [4, 10], change: -38, clear: true, since: 1976, span: 34, frame: [323, 263, 314, 182] },
  { id: "silver-washed", name: "Silver-washed fritillary", group: 0, months: [6, 8], change: 247, clear: true, since: 1976, span: 73, frame: [643, 273, 314, 162] },
  { id: "dark-green", name: "Dark green fritillary", group: 0, months: [6, 8], change: 463, clear: true, since: 1976, span: 66, frame: [963, 266, 314, 175] },
  { id: "large-white", name: "Large white", group: 1, months: [4, 11], change: -28, clear: false, since: 1976, span: 66, frame: [1283, 277, 314, 153] },
  { id: "small-white", name: "Small white", group: 1, months: [4, 10], change: -10, clear: false, since: 1976, span: 50, frame: [1603, 278, 314, 152] },
  { id: "orange-tip", name: "Orange-tip", group: 1, months: [4, 6], change: 29, clear: true, since: 1976, span: 48, frame: [3, 514, 314, 152] },
  { id: "brimstone", name: "Brimstone", group: 1, months: [2, 11], change: 45, clear: true, since: 1976, span: 60, frame: [323, 476, 314, 228] },
  { id: "speckled-wood", name: "Speckled wood", group: 1, months: [4, 10], change: 86, clear: true, since: 1976, span: 50, frame: [643, 500, 314, 179] },
  { id: "ringlet", name: "Ringlet", group: 1, months: [6, 7], change: 253, clear: true, since: 1976, span: 50, frame: [963, 499, 314, 181] },
  { id: "small-skipper", name: "Small skipper", group: 1, months: [6, 8], change: -75, clear: true, since: 1976, span: 30, frame: [1292, 510, 296, 159] },
  { id: "large-skipper", name: "Large skipper", group: 1, months: [5, 8], change: -30, clear: true, since: 1976, span: 34, frame: [1603, 511, 314, 158] },
  { id: "common-blue", name: "Common blue", group: 1, months: [5, 9], change: -25, clear: false, since: 1976, span: 36, frame: [3, 742, 314, 167] },
  { id: "holly-blue", name: "Holly blue", group: 1, months: [3, 10], change: 185, clear: true, since: 1976, span: 36, frame: [323, 741, 314, 170] },
  { id: "red-admiral", name: "Red admiral", group: 1, months: [1, 12], change: 338, clear: true, since: 1976, span: 70, frame: [643, 745, 314, 161] },
  { id: "painted-lady", name: "Painted lady", group: 1, months: [5, 9], change: 60, clear: false, since: 1976, span: 66, frame: [963, 737, 314, 177] },
  { id: "essex-skipper", name: "Essex skipper", group: 2, change: -33, clear: false, since: 1977, span: 28, frame: null },
  { id: "brown-argus", name: "Brown argus", group: 2, change: 28, clear: false, since: 1976, span: 29, frame: [1284, 751, 312, 149] },
  { id: "purple-hairstreak", name: "Purple hairstreak", group: 2, change: -20, clear: false, since: 1976, span: 38, frame: [1603, 734, 314, 184] },
  { id: "small-heath", name: "Small heath", group: 2, change: -46, clear: true, since: 1976, span: 36, frame: [3, 975, 314, 174] },
  { id: "green-hairstreak", name: "Green hairstreak", group: 2, change: -37, clear: true, since: 1976, span: 30, frame: [393, 954, 174, 216] },
  { id: "dingy-skipper", name: "Dingy skipper", group: 2, change: -4, clear: false, since: 1976, span: 30, frame: [643, 982, 314, 160] },
  { id: "grizzled-skipper", name: "Grizzled skipper", group: 2, change: -48, clear: true, since: 1976, span: 28, frame: [983, 988, 274, 148] },
  { id: "marsh-fritillary", name: "Marsh fritillary", group: 2, change: -55, clear: true, since: 1982, span: 45, frame: [1283, 979, 314, 166] },
  { id: "wall", name: "Wall", group: 2, change: -85, clear: true, since: 1976, span: 50, frame: [1603, 976, 314, 172] },
  { id: "white-letter", name: "White-letter hairstreak", group: 2, change: -80, clear: true, since: 1976, span: 36, frame: [3, 1185, 314, 225] },
  { id: "white-admiral", name: "White admiral", group: 2, change: -63, clear: true, since: 1976, span: 62, frame: [323, 1217, 314, 162] },
  { id: "clouded-yellow", name: "Clouded yellow", group: 2, change: 451, clear: true, since: 1979, span: 57, frame: [643, 1210, 314, 176] },
  { id: "purple-emperor", name: "Purple emperor", group: 4, change: 136, clear: true, since: 1979, span: 80, frame: [1603, 1221, 314, 153] },
  { id: "pearl-bordered", name: "Pearl-bordered fritillary", group: 3, change: -78, clear: true, since: 1978, span: 45, frame: [963, 1206, 314, 184] },
  { id: "high-brown", name: "High brown fritillary", group: 3, change: -66, clear: true, since: 1978, span: 63, frame: [1283, 1222, 314, 152] }
];
