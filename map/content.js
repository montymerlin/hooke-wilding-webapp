// The words and places on the map. Kept apart from the code so they can be edited without touching it.
// kind: "wild" (land looked after for nature) or "people" (neighbours, open to the public or trading publicly).
const PLACES = [
  { id: "farm", kind: "farm", at: [-2.66528, 50.80332], name: "Hooke Farm" },

  { id: "kingcombe", kind: "wild", at: [-2.63299, 50.78984], name: "Kingcombe Meadows",
    text: "Old meadows a little way down the river, looked after by Dorset Wildlife Trust. With Powerstock Common they make one National Nature Reserve of about 310 hectares.",
    how: "Reported by Dorset Wildlife Trust." },
  { id: "powerstock", kind: "wild", at: [-2.64404, 50.77434], name: "Powerstock Common",
    text: "Ancient woodland, scrub and rough grassland on clay that keeps slipping. The other half of the National Nature Reserve.",
    how: "Reported by Dorset Wildlife Trust and Dorset National Landscape." },
  { id: "rampisham", kind: "wild", at: [-2.64329, 50.80931], name: "Rampisham Down",
    text: "More than 70 hectares of lowland acid grassland, the largest stretch in Dorset. It survived beneath the BBC's radio masts, and has been protected as a Site of Special Scientific Interest since 2013.",
    how: "Reported by Natural England, by way of Wikipedia." },
  { id: "hookepark", kind: "wild", at: [-2.6746, 50.79086], name: "Hooke Park",
    text: "A 150-hectare working forest where architecture students design and build with the timber around them. The land under the trees is some of the most slumped and folded on this map.",
    how: "Reported by the Architectural Association. The slumped ground is measured, from the laser scan." },
  { id: "mapperton", kind: "wild", at: [-2.70622, 50.79428], name: "Mapperton Wildlands",
    text: "A large estate giving land back to nature. It feels like a neighbour, but rain falling there runs the other way, down the Brit to West Bay.",
    how: "Reported by the estate and Rewilding Britain. The river direction is worked out from the terrain." },

  { id: "trout", kind: "people", at: [-2.66251, 50.80145], name: "Hooke Springs Trout Farm",
    text: "A family-run farm that has raised brown and rainbow trout for more than forty years, in spring water that rarely falls below 7°C. Its fish restock rivers and lakes.",
    how: "Reported by the farm's own website. The pin is placed by eye, on the ponds in the laser scan." },
  { id: "court", kind: "people", at: [-2.66787, 50.80045], name: "Hooke Court",
    text: "A 17th-century manor house, listed Grade II*, on a site with older medieval buildings. Time Team dug here in 2007.",
    how: "Reported by Historic England and Wikipedia." },
  { id: "church", kind: "people", at: [-2.661, 50.79895], name: "St Giles, Hooke",
    text: "The parish church, in a village of 157 people at the 2011 census.",
    how: "Reported by the Church of England and the census." },
  { id: "hookepark2", same: "hookepark", kind: "people", at: [-2.6746, 50.79086], name: "Hooke Park" },
  { id: "eggardon", kind: "people", at: [-2.65057, 50.75008], name: "Eggardon Hill",
    text: "An Iron Age hillfort on the edge of the chalk, partly cared for by the National Trust. On a clear day it looks out over Lyme Bay.",
    how: "Reported by the National Trust." },
];

const LENSES = {
  home: {
    title: "Nine acres at the head of a river",
    body: `<p>Hooke Farm sits where two small valleys meet and become the River Hooke. Rain from about eight square kilometres of hill above runs down past its southern edge.</p>
           <p>Turn the map, come closer, or pick a way of seeing below.</p>`,
    how: "Trees, hedges and roofs stand where a laser survey found them in the winter of 2020 to 2021. The area is worked out from the shape of the ground." },
  ground: {
    title: "Lift the trees off the land",
    body: `<p>A plane flew over with a laser and measured the ground every metre, even beneath the woods. Slide to see it.</p>
           <label class="lift" for="lift"><span>Trees</span><input id="lift" type="range" min="0" max="100" value="0"><span>Bare ground</span></label>
           <p>Things to look for:</p>
           <div class="chips"><button data-look="slip">Slumped ground</button><button data-look="ponds">Trout ponds</button><button data-look="pits">Hollows on the hill</button></div>`,
    how: "Measured: Environment Agency laser survey, 1 metre, flown in December 2020 and February 2021." },
  water: {
    title: "Let a drop of rain fall",
    body: `<p>Tap anywhere on the land and watch where the water goes. Hooke is close to the edge of three river basins, so a short walk can change which sea it reaches.</p>
           <div class="chips"><button data-drop="-2.66528,50.80445">From the farm</button><button data-drop="-2.6838,50.7945">Over the hill</button><button data-drop="-2.7065,50.8412">Up on the ridge</button></div><p id="river" hidden style="margin-top:12px"></p>`,
    how: "Worked out from the terrain, following the steepest way down." },
  trees: {
    title: "Hedges join the woods together",
    body: `<p>About a sixth of the land for two kilometres around the farm is under trees and hedges taller than three metres. Tap one to read its height.</p>
           <div class="ramp"><span>2 m</span><i></i><span>30 m</span></div><p id="height"></p>`,
    how: "Measured by laser in the winter of 2020 to 2021, with woodland cleared since then taken off. Beyond two kilometres, modelled from satellite pictures." },
  wild: {
    title: "A stepping stone between wild places",
    body: `<p>Some of Dorset's best wild land lies within a few kilometres. Distances are in a straight line from the farm.</p><ul class="list" data-list="wild"></ul>`,
    how: "Wildlife sightings come next, once local records are added. Nests and roosts will never be shown." },
  people: {
    title: "No piece of land stands alone",
    body: `<p id="parcel">Each line is the edge of a registered piece of land. Tap one to see whose ground its rain crosses next.</p><p><strong>Neighbours you can visit or read about</strong></p><ul class="list" data-list="people"></ul>`,
    how: "Places from public websites. Land shapes from HM Land Registry, December 2026: close, but not exact legal boundaries. Where the rain goes is worked out from the terrain." },
};

// The opening card changes as you move out from the farm.
const SCALES = {
  farm: LENSES.home,
  valley: { title: "A valley on the edge of the chalk",
    body: `<p>The river has cut down through the chalk into the greensand and clay below, and springs rise along the way. So there are trout ponds, old cress beds and wet woods here.</p><p>This is the Dorset National Landscape, close to where the open downs give way to small, folded fields.</p>`,
    how: "Reported in the Frome Headwaters Chalk Stream Restoration Strategy, 2024." },
  river: { title: "Forty square kilometres, one river",
    body: `<p>Everything that falls inside the Hooke's catchment leaves by the same door. The river runs about eleven kilometres to Maiden Newton, where it joins the Frome.</p><p>The hill just south-west of the farm is the edge. Beyond it, water belongs to the Brit.</p>`,
    how: "Official figures: Environment Agency, 40.3 km² and 11.3 km. The edge is worked out from the terrain." },
  sea: { title: "Which world does Hooke belong to?",
    body: `<p>By water, it belongs to the Frome and Poole Harbour. By nature, the global map of ecoregions puts it in the Celtic broadleaf forests, about six kilometres from the English Lowlands beech forests.</p><p>Hooke is a place of edges: between chalk and clay, and between three rivers that reach two different seas.</p>`,
    how: "Ecoregions 2017 is a coarse map, so treat that line as a wide, soft one." },
};

// Views worth flying to from the Ground lens.
const LOOKS = {
  slip: { center: [-2.6835, 50.7985], zoom: 15.1, pitch: 50, bearing: 160,
    title: "Ground that slid", text: "These ripples look like old landslips, where wet clay gave way beneath the greensand. Under the trees of Hooke Park you would hardly see them from the air.",
    how: "The shapes are measured. Calling them landslips is our reading, and it fits the published description of these hills." },
  ponds: { center: [-2.6628, 50.8018], zoom: 16.4, pitch: 45, bearing: 0,
    title: "Ponds in rows", text: "The straight-sided shapes just below the farm look like the trout farm's ponds. Older cress beds are marked nearby on the farm plan.",
    how: "Measured shapes, our reading. A neighbour could confirm it in a minute." },
  pits: { center: [-2.6446, 50.8158], zoom: 15, pitch: 48, bearing: 10,
    title: "What made these hollows?", text: "Small round hollows are scattered over the hilltops. They could be old chalk or marl pits, or places where the chalk has dissolved and sunk. The map can't tell which.",
    how: "Measured shapes, cause unknown. A good question for someone who has farmed here." },
};

const VIEWS = {
  farm: { center: [-2.6649, 50.8030], zoom: 16.1, pitch: 58, bearing: -14 },
  valley: { center: [-2.6600, 50.7985], zoom: 13.7, pitch: 58, bearing: -14 },
  river: { center: [-2.6300, 50.7920], zoom: 11.75, pitch: 46, bearing: -6 },
  sea: { center: [-2.4700, 50.8350], zoom: 9.0, pitch: 18, bearing: 0 },
};

// Where rivers meet the sea, to name the end of a drop's journey.
const MOUTHS = [
  [-2.02, 50.69, "Poole Harbour"], [-2.763, 50.709, "the sea at West Bay"], [-3.0, 51.2, "the Bristol Channel"], [-3.055, 50.702, "the sea at Seaton"],
  [-2.903, 50.733, "the sea at Charmouth"], [-2.93, 50.722, "the sea at Lyme Regis"], [-2.73, 50.697, "the sea at Burton Bradstock"], [-2.45, 50.61, "the sea at Weymouth"],
  [-2.6, 50.655, "the Fleet, behind Chesil Beach"], [-3.3, 50.63, "the sea at Budleigh Salterton"], [-2.22, 50.62, "the sea near Lulworth"],
];
const TAGS = [
  { at: [-2.628, 50.7852], text: "River Hooke", min: 12, max: 15.4, lens: "water" }, { at: [-2.558, 50.766], text: "River Frome", min: 10.4, max: 14, lens: "water" },
  { at: [-2.763, 50.752], text: "River Brit", min: 10.4, max: 14, lens: "water" },
  { at: [-2.10, 50.665], text: "Poole Harbour", max: 10.6, sea: 1 }, { at: [-2.86, 50.625], text: "Lyme Bay", max: 11.2, sea: 1 }, { at: [-3.09, 51.235], text: "Bristol Channel", max: 10.4, sea: 1 },
  { at: [-2.437, 50.712], text: "Dorchester", max: 11.2, min: 8.6 }, { at: [-2.758, 50.735], text: "Bridport", max: 12.2, min: 9.4 }, { at: [-2.633, 50.943], text: "Yeovil", max: 11.2, min: 8.6 },
];

/* captions for the two pictures from the air: roomy, then short for phones */
const AERIAL = {
  2014: ["Photographed from a plane in January 2014. Further out, satellite colour from June 2026.", "Photo from a plane, January 2014"],
  2026: ["Satellite colour from June 2026, sharpened with the laser survey.", "Satellite blend, June 2026"],
};
