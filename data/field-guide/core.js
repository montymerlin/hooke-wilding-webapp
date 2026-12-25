// Hooke Farm field guide: groups, places and the shared species list.
// Species are added by the files beside this one (birds.js, mammals.js and so on).
//
// Each species can carry:
//   id, commonName, scientificName, group, range ("hooke", "spot", "further" or "lost")
//   notes            what it is and where to look at Hooke
//   identification   { label, text } the key features to recognise it
//   watchFor         short field cues
//   months / best    "all", "3-10", "10-3" or "3-4,7-8": when it is around, and when it is easiest to see
//   places           ids from `places` below
//   features         ids of wilding features on the Explore map
//   confusedWith     [{ id, tip }] how to tell it from a similar species in the guide
//   recorded         { text, url, title } evidence that it has been found at Hooke
//   returning        { status, lost, now, needs } for the Lost and returning collection; see lost-returning.js
//   spot             { why } for the Can you spot it? list; see can-you-spot-it.js
//   kind             "butterfly" or "moth", in the butterflies and moths group
//   trend            { direction, change, recent, since, until, area } how its numbers are doing nationally; direction is
//                    "up", "down" or "none", change and recent (the last ten years) are percentages. Use "up" or "down",
//                    and give recent, only where the source calls the change statistically significant
//   photos           photographs; the first leads. More are merged in from photos.js
//   seasonality, conservation, sources
window.__FIELD_GUIDE__ = {
  groups: [
    { id: "birds", name: "Birds", blurb: "Garden, hedge and field birds, from wrens in the dead hedge to buzzards over the valley." },
    { id: "mammals", name: "Mammals", blurb: "Moles, bats and the night-time visitors that leave signs more often than they show themselves." },
    { id: "amphibians-reptiles", name: "Amphibians & reptiles", blurb: "Toads, frogs and newts in the pools, and the slow worms and snakes that bask nearby." },
    { id: "butterflies-moths", name: "Butterflies & moths", blurb: "Butterflies of the long grass, hedges and garden, and moths to look for by day or at dusk." },
    { id: "insects", name: "Insects & pollinators", blurb: "Bees, dragonflies, ladybirds and the hoverflies that work the meadow and veg garden." },
    { id: "plants", name: "Plants & trees", blurb: "Wet-meadow flowers, orchids in the long grass, and the trees along the Sweet Track." },
    { id: "fungi", name: "Fungi & lichens", blurb: "The quiet recyclers on fallen wood, and the lichens that colour the stones." },
  ],
  places: [
    { id: "pools", name: "Pools & mill pond", blurb: "Spring-fed pools on the old mill pond site, and the smaller toad pond.", features: ["old-mill-pond", "toad-pond"] },
    { id: "wet-meadow", name: "Wet meadow", blurb: "The water meadow crossed by the Sweet Track, with alders along its edge.", features: ["our-sweet-track"] },
    { id: "long-grass", name: "Long grass & meadow", blurb: "Grass left long with mown paths through it, cut only a couple of times a year.", features: ["wildflower-meadow", "insect-homes", "giant-chair"] },
    { id: "hedges", name: "Hedges, trees & deadwood", blurb: "The dead hedge, fallen tree and old trees where shelter and food overlap.", features: ["dead-hedge", "fallen-tree", "tree-lith", "monkey-puzzle", "hibernaculum"] },
    { id: "gardens", name: "Orchard & veg garden", blurb: "Fruit trees, flowering veg beds and the green roof.", features: ["orchard", "wild-veg-garden", "green-roof", "hen-henge"] },
    { id: "buildings", name: "Buildings, boxes & stones", blurb: "Barns, nest boxes, the Bat Egg and the standing stones.", features: ["barn-owl-box", "wild-bees-birds", "the-bat-egg", "rats", "standing-stones"] },
    { id: "beyond", name: "Fields & countryside beyond", blurb: "The bridleway, the fields around the farm and the wider West Dorset valley.", features: ["public-bridleway"] },
  ],
  sightings: {
    email: "julia@juliahailes.com",
    inaturalist: "https://www.inaturalist.org/observations/upload",
  },
  species: [],
};
