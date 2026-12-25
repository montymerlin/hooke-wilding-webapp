// Lost and returning: species that Dorset and the South West have lost, nearly lost, or are getting back.
// range is "lost". Each one carries `returning`:
//   status  "gone", "hanging-on", "returning" or "debated" (labels are in field-guide.js)
//   lost    when and why it went
//   now     where the nearest ones are today
//   needs   what it would take at Hooke
// `onFarmMap` links the page to the animal's place on the farm map (missing.js).
window.__FIELD_GUIDE__.species.push(...[
 {
  "id": "water-vole",
  "commonName": "Water vole",
  "scientificName": "Arvicola amphibius",
  "painting": {
   "src": "assets/field-guide/paintings/water-vole.webp",
   "alt": "A painted illustration of a water vole nibbling a green rush, on a turquoise brushstroke",
   "artist": "Illustration made with AI in the style of the Heard a Bird paintings"
  },
  "group": "mammals",
  "range": "lost",
  "onFarmMap": true,
  "returning": {
   "status": "hanging-on",
   "lost": "Britain has lost around 90% of its water voles since the 1970s, to American mink and to the loss of soft, plant-filled banks.",
   "now": "Scarce in Dorset. A 2023 survey looked at six sites in the county and found signs at only one.",
   "needs": "Lush, unmown edges on the pools and the stream, and no mink for miles around. Mink control has to come first and has to cover the whole river, so this is a project to share with neighbours."
  },
  "notes": "Ratty from The Wind in the Willows. It lives in burrows along slow, grassy water and gives itself away with a 'plop' as it dives.",
  "identification": {
   "label": "Adult",
   "text": "Chestnut-brown and chubby, with a blunt nose, small ears almost hidden in the fur, and a furry tail."
  },
  "watchFor": [
   "Neat piles of cut stems, about 8 cm long and sliced at an angle",
   "Burrow holes 4 to 8 cm wide at the water's edge",
   "A 'plop' as you walk by"
  ],
  "months": "all",
  "best": "4-9",
  "whereInDorset": "Slow streams, ditches and marshes with thick bankside plants.",
  "confusedWith": [
   {
    "id": "brown-rat",
    "tip": "A rat has a pointed face, ears that stick out and a long, scaly tail."
   }
  ],
  "sources": [
   {
    "title": "The Wildlife Trusts: Water vole",
    "url": "https://www.wildlifetrusts.org/wildlife-explorer/mammals/water-vole",
    "note": "Identification, signs and habitat."
   },
   {
    "title": "PTES: Water vole survey results",
    "url": "https://ptes.org/press-release-water-vole-watchers-needed-to-survey-local-waterways/",
    "note": "National decline and the 2023 Dorset survey sites."
   },
   {
    "title": "PTES: Water vole releases in Britain",
    "url": "https://ptes.org/campaigns/water-voles/water-vole-releases-and-conservation-translocations-in-britain/",
    "note": "What a release needs, including mink control."
   }
  ]
 },
 {
  "id": "hazel-dormouse",
  "commonName": "Hazel dormouse",
  "scientificName": "Muscardinus avellanarius",
  "painting": {
   "src": "assets/field-guide/paintings/hazel-dormouse.webp",
   "alt": "A painted illustration of a golden hazel dormouse climbing a hazel twig, on a dusk-blue brushstroke",
   "artist": "Illustration made with AI in the style of the Heard a Bird paintings"
  },
  "group": "mammals",
  "range": "lost",
  "onFarmMap": true,
  "returning": {
   "status": "hanging-on",
   "lost": "Numbers in Britain fell by 70% between 2000 and 2022, as hedges were cut hard and woods grew dark and cut off from each other.",
   "now": "Close by. Dorset Wildlife Trust's Powerstock Common, about two miles from Hooke, counted far more dormice in 2025 than its average for the years before.",
   "needs": "Thick hedges of hazel, bramble and honeysuckle that join up with the woods, cut only every few years. If the hedges connect, dormice could arrive on their own."
  },
  "notes": "A golden, thumb-sized climber that rarely touches the ground in summer and sleeps through the winter in a nest at the foot of a hedge.",
  "identification": {
   "label": "Adult",
   "text": "Ginger all over, with big black eyes and a thick, furry tail. The body is only 6 to 9 cm long."
  },
  "watchFor": [
   "Hazelnuts with a smooth, round hole",
   "Woven balls of honeysuckle bark in a hedge",
   "Active only at night"
  ],
  "months": "4-10",
  "best": "9-10",
  "seasonality": {
   "Spring": "Wakes from hibernation",
   "Summer": "Climbs through hedges and trees at night",
   "Autumn": "Fattens up on hazelnuts and berries",
   "Winter": "Asleep at ground level"
  },
  "whereInDorset": "Old hazel woods and thick hedges, including Powerstock Common.",
  "sources": [
   {
    "title": "The Wildlife Trusts: Hazel dormouse",
    "url": "https://www.wildlifetrusts.org/wildlife-explorer/mammals/hazel-dormouse",
    "note": "Identification and seasons."
   },
   {
    "title": "Dorset Wildlife Trust: Dormice at Powerstock Common",
    "url": "https://www.dorsetwildlifetrust.org.uk/node/5261",
    "note": "The 2025 counts and the national decline."
   }
  ]
 },
 {
  "id": "otter",
  "commonName": "Otter",
  "scientificName": "Lutra lutra",
  "group": "mammals",
  "range": "lost",
  "returning": {
   "status": "returning",
   "lost": "Largely gone from Dorset by the 1970s, after pesticides poisoned the rivers.",
   "now": "Back across much of the county. The River Frome, which the Hooke flows into, is a stronghold.",
   "needs": "Clean water, fish and a quiet, overgrown bank to lie up in. Otters travel a long way in a night, so one may already pass through."
  },
  "notes": "Proof that lost animals can come back. Once the worst pesticides were banned and rivers became cleaner, otters found their own way home.",
  "identification": {
   "label": "Adult",
   "text": "Grey-brown with a pale throat, a broad flat head and a long, thick tail. The body is 60 to 80 cm long."
  },
  "watchFor": [
   "Droppings on rocks and under bridges that smell of jasmine tea",
   "Five-toed prints, 6 to 7 cm across, in the mud",
   "A line of bubbles at dusk"
  ],
  "months": "all",
  "best": "all",
  "whereInDorset": "Rivers across the county, especially the Frome.",
  "sources": [
   {
    "title": "Dorset Wildlife Trust: Otters, a conservation comeback",
    "url": "https://www.dorsetwildlifetrust.org.uk/blog/amanda-broom/otters-dorset-conservation-comeback",
    "note": "Loss and recovery in Dorset."
   },
   {
    "title": "The Wildlife Trusts: Otter",
    "url": "https://www.wildlifetrusts.org/wildlife-explorer/mammals/european-otter",
    "note": "Identification and signs."
   }
  ]
 },
 {
  "id": "beaver",
  "commonName": "Eurasian beaver",
  "scientificName": "Castor fiber",
  "painting": {
   "src": "assets/field-guide/paintings/beaver.webp",
   "alt": "A painted illustration of a beaver holding a willow twig, on an ochre brushstroke",
   "artist": "Illustration made with AI in the style of the Heard a Bird paintings"
  },
  "group": "mammals",
  "range": "lost",
  "onFarmMap": true,
  "returning": {
   "status": "returning",
   "lost": "Hunted to extinction in Britain by the 16th century, for its fur, meat and scent glands.",
   "now": "On our own river. A family has lived in a fenced enclosure on the River Hooke since February 2021, and wild beavers were released at Studland in March 2025.",
   "needs": "A licence, and the agreement of everyone along the river. Dorset Wildlife Trust has proposed releasing beavers into the Hooke and Frome, so the part for Hooke Farm is to be a willing neighbour with room for water."
  },
  "notes": "Beavers build dams, and dams make pools that slow floods and fill with life. Of all the animals here, this is the one most likely to change the valley.",
  "identification": {
   "label": "Adult",
   "text": "A large, dark-brown swimmer with a blunt head and a flat, scaly tail. Usually only the head and back show above the water."
  },
  "watchFor": [
   "Tree stumps gnawed to a pencil point",
   "Sticks stripped of their bark",
   "Dams and lodges",
   "Out at dawn and dusk"
  ],
  "months": "all",
  "best": "5-9",
  "whereInDorset": "The fenced enclosure on the River Hooke, and wild at Studland in Purbeck.",
  "sources": [
   {
    "title": "Dorset Wildlife Trust: Wild beavers on the Hooke and Frome",
    "url": "https://www.dorsetwildlifetrust.org.uk/public-consultation-potential-wild-beaver-release-river-hooke-and-frome-catchment",
    "note": "The proposed release."
   },
   {
    "title": "National Trust: Purbeck beavers",
    "url": "https://www.nationaltrust.org.uk/services/media/purbeck-beaver-wetland-update",
    "note": "The wild release at Studland."
   },
   {
    "title": "The Wildlife Trusts: Beavers",
    "url": "https://wildlifetrusts.org/on-land/beavers",
    "note": "Signs and behaviour."
   }
  ]
 },
 {
  "id": "pine-marten",
  "commonName": "Pine marten",
  "scientificName": "Martes martes",
  "group": "mammals",
  "range": "lost",
  "returning": {
   "status": "returning",
   "lost": "Trapped by gamekeepers and squeezed out as woods were felled, until it had vanished from most of England.",
   "now": "One was filmed at Studland in May 2025, though nobody knows where it came from. Martens are thriving in the New Forest, and 34 were released on Dartmoor and Exmoor in 2024 and 2025.",
   "needs": "Big, connected woods with hollow trees. Hooke is too small on its own, but a den box in a quiet tree would make a good stopping place."
  },
  "notes": "A cat-sized climber that hunts through the treetops, and eats berries, voles and grey squirrels.",
  "identification": {
   "label": "Adult",
   "text": "Chestnut-brown with a creamy-yellow bib and a long, bushy tail. The body is about 50 cm long."
  },
  "watchFor": [
   "Mostly active at night",
   "Twisted droppings left on paths and rocks",
   "A pale bib on a trail camera"
  ],
  "months": "all",
  "best": "5-9",
  "whereInDorset": "One filmed at Studland, with possible sightings in Wareham Forest.",
  "sources": [
   {
    "title": "Swanage News: Pine marten caught on camera in Studland",
    "url": "https://www.swanage.news/rare-and-endangered-pine-marten-caught-on-camera-in-studland/",
    "note": "The 2025 Dorset record."
   },
   {
    "title": "Devon Wildlife Trust: Two Moors Pine Marten Project",
    "url": "https://www.devonwildlifetrust.org/two-moors-pine-marten-project-timeline",
    "note": "Releases on Dartmoor and Exmoor."
   },
   {
    "title": "The Wildlife Trusts: Pine marten",
    "url": "https://www.wildlifetrusts.org/wildlife-explorer/mammals/pine-marten",
    "note": "Identification and habitat."
   }
  ]
 },
 {
  "id": "wildcat",
  "commonName": "Wildcat",
  "scientificName": "Felis silvestris",
  "group": "mammals",
  "range": "lost",
  "returning": {
   "status": "gone",
   "lost": "Gone from southern England for centuries, after long persecution and the clearing of the woods.",
   "now": "The only wild ones in Britain are in Scotland. A project led by Devon Wildlife Trust is exploring a return to the South West, with no release date yet.",
   "needs": "A large area of wood and rough grass, and neutered pet cats for miles around, because wildcats breed with them. This is one to support from Hooke rather than release here."
  },
  "notes": "Britain's only native cat. It looks like a heavy tabby, but it has never been tame.",
  "identification": {
   "label": "Adult",
   "text": "Stockier than a pet tabby, with a thick tail that has black bands and a blunt black tip."
  },
  "watchFor": [
   "None live wild in Dorset today",
   "Any tabby you see here is a pet or a feral cat"
  ],
  "whereInDorset": "None today.",
  "sources": [
   {
    "title": "Devon Wildlife Trust: South West Wildcat Project",
    "url": "https://www.devonwildlifetrust.org/south-west-wildcat-project",
    "note": "The possible return to the South West."
   },
   {
    "title": "PTES: Wildcat",
    "url": "https://ptes.org/get-informed/facts-figures/wildcat/",
    "note": "History, identification and threats."
   }
  ]
 },
 {
  "id": "common-crane",
  "commonName": "Common crane",
  "scientificName": "Grus grus",
  "painting": {
   "src": "assets/field-guide/paintings/common-crane.webp",
   "alt": "A painted illustration of a common crane walking in front of a coral circle",
   "artist": "Illustration made with AI in the style of the Heard a Bird paintings"
  },
  "group": "birds",
  "range": "lost",
  "onFarmMap": true,
  "returning": {
   "status": "returning",
   "lost": "Stopped breeding in Britain about 400 years ago, after the marshes were drained and the birds were hunted for feasts.",
   "now": "Cranes were released on the Somerset Levels between 2010 and 2014, and one pair was breeding in Dorset in 2023. Across the UK there were 87 pairs in 2025.",
   "needs": "Wide, wet, undisturbed marsh. The wet meadow is too small for a nest, so the hope at Hooke is a pair flying over."
  },
  "notes": "About as tall as a five-year-old child, and famous for its dancing. The River Crane in east Dorset may be named after it, or after the heron.",
  "identification": {
   "label": "Adult",
   "text": "Tall and grey, with a black and white neck, a red patch on the crown and a drooping bustle of tail feathers."
  },
  "watchFor": [
   "A loud, bugling call that carries for miles",
   "Flies with its neck stretched straight out",
   "Pairs bowing and leaping in spring"
  ],
  "months": "all",
  "best": "3-4",
  "whereInDorset": "Very few. The Somerset Levels are the best place nearby to see them.",
  "sources": [
   {
    "title": "RSPB: The Great Crane Project",
    "url": "https://www.rspb.org.uk/whats-happening/news/the-great-crane-project",
    "note": "The Somerset releases and the Dorset pair."
   },
   {
    "title": "RSPB, on Mark Avery's blog: Record year for cranes",
    "url": "https://markavery.info/2026/04/02/rspb-uks-tallest-bird-the-crane-has-record-high-year/",
    "note": "UK numbers in 2025."
   },
   {
    "title": "The Wildlife Trusts: Common crane",
    "url": "https://www.wildlifetrusts.org/wildlife-explorer/birds/herons-egrets-spoonbill-and-crane/common-crane",
    "note": "Identification and habitat."
   },
   {
    "title": "Wikipedia: River Crane, Dorset",
    "url": "https://en.wikipedia.org/wiki/River_Crane,_Dorset",
    "note": "Where the river's name may come from."
   }
  ]
 },
 {
  "id": "white-stork",
  "commonName": "White stork",
  "scientificName": "Ciconia ciconia",
  "group": "birds",
  "range": "lost",
  "returning": {
   "status": "debated",
   "lost": "It may never have been lost. The only old breeding record in Britain is from Scotland in 1416, and in 2026 Natural England said it was not a native breeding bird.",
   "now": "A new population is growing at Knepp in Sussex after releases there, and 21 birds were released in Cornwall in August 2026.",
   "needs": "Tall trees or a nest platform, and wet grassland full of worms and insects. No licence is needed, but there are lost species with a stronger case."
  },
  "notes": "The great white birds in the film Derek vs Derek. They nest on rooftops across Europe and greet each other by clattering their bills.",
  "identification": {
   "label": "Adult",
   "text": "White with black wing tips, and a long red bill and red legs."
  },
  "watchFor": [
   "Soars on broad, flat wings with its neck stretched out",
   "Bill-clattering at the nest",
   "Walks slowly through short, wet grass"
  ],
  "months": "3-9",
  "best": "4-8",
  "whereInDorset": "Only an occasional visitor passing over.",
  "confusedWith": [
   {
    "id": "common-crane",
    "tip": "A crane is grey, with a bushy tail and dark legs."
   }
  ],
  "sources": [
   {
    "title": "Natural England: White stork and other vagrant birds",
    "url": "https://naturalengland.blog.gov.uk/2026/05/08/white-stork-black-stork-and-other-vagrant-bird-species/",
    "note": "Its history in Britain, and why no licence is needed."
   },
   {
    "title": "The Post: White storks released in Cornwall",
    "url": "https://www.thepost.uk.com/news/environment-news/white-storks-soar-over-cornwall-as-project-reintroduces-them-to-wild-940498",
    "note": "The August 2026 release."
   }
  ]
 },
 {
  "id": "osprey",
  "commonName": "Osprey",
  "scientificName": "Pandion haliaetus",
  "group": "birds",
  "range": "lost",
  "returning": {
   "status": "returning",
   "lost": "Shot and robbed of its eggs until it had disappeared from southern England.",
   "now": "Young birds were brought from Scotland to Poole Harbour. One pair there has bred every summer from 2022 to 2026 and raised 17 chicks.",
   "needs": "Nothing we can build here. Ospreys need open water full of fish, but one on its way to Africa could stop to look at the pools."
  },
  "notes": "A fishing hawk that plunges feet first into the water. Dorset's own pair shows how quickly a bird can return when people give it a hand.",
  "identification": {
   "label": "Adult",
   "text": "Dark brown above and white below, with a white head and a dark stripe through the eye. The wings span about 1.6 m."
  },
  "watchFor": [
   "Long, narrow wings held with a kink, like a large gull",
   "Hovers, then dives feet first",
   "Passing birds in April and September"
  ],
  "months": "3-9",
  "best": "4-8",
  "whereInDorset": "Poole Harbour in summer.",
  "confusedWith": [
   {
    "id": "buzzard",
    "tip": "A buzzard has broader, shorter wings and a dark head."
   }
  ],
  "sources": [
   {
    "title": "Roy Dennis Wildlife Foundation: 2026 review of the year",
    "url": "https://roydennis.org/2026-review-of-the-year",
    "note": "Breeding at Poole Harbour."
   },
   {
    "title": "The Wildlife Trusts: Osprey",
    "url": "https://www.wildlifetrusts.org/wildlife-explorer/birds/birds-prey/osprey",
    "note": "Identification and seasons."
   }
  ]
 },
 {
  "id": "nightingale",
  "commonName": "Nightingale",
  "scientificName": "Luscinia megarhynchos",
  "group": "birds",
  "range": "lost",
  "returning": {
   "status": "hanging-on",
   "lost": "Around 1970 it was found in 31 of Dorset's ten-kilometre map squares. Since 2012 it has been found in only three.",
   "now": "Almost gone from the county. Most of Britain's nightingales are now in the south-east, including at Knepp in Sussex, where farmland was left to grow wild.",
   "needs": "A big, tangled patch of blackthorn and bramble, thick down to the ground. The way to help is to let the scrub grow and hope that a passing bird stays."
  },
  "notes": "A plain brown bird with the most famous song in Britain, sung by day and by night from deep inside a thicket.",
  "identification": {
   "label": "Adult",
   "text": "Like a large, slim robin without the red breast: plain brown, with a warm rusty tail."
  },
  "watchFor": [
   "Rich whistles, a rising crescendo and deep 'jug-jug' notes",
   "Sings from dense scrub, and is hard to see",
   "Still, warm nights in late April and May"
  ],
  "months": "4-9",
  "best": "4-5",
  "whereInDorset": "A handful of thickets at most.",
  "confusedWith": [
   {
    "id": "robin",
    "tip": "A robin also sings at night, but its song is thinner and sadder."
   }
  ],
  "sources": [
   {
    "title": "Dorset Bird Club newsletter 96",
    "url": "https://dorsetbirds.co.uk/wp-content/uploads/2020/11/DBC-Newsletter-96-1mb.pdf",
    "note": "The decline in Dorset, square by square."
   },
   {
    "title": "The Wildlife Trusts: Nightingale",
    "url": "https://www.wildlifetrusts.org/wildlife-explorer/birds/thrushes-chats-flycatchers-starling-dipper-and-wren/nightingale",
    "note": "Identification, season and where it breeds."
   },
   {
    "title": "Knepp: Nightingales",
    "url": "https://knepp.co.uk/rewilding/wildlife-successes/nightingales/",
    "note": "How scrub brought them back."
   }
  ]
 },
 {
  "id": "chough",
  "commonName": "Chough",
  "scientificName": "Pyrrhocorax pyrrhocorax",
  "group": "birds",
  "range": "lost",
  "returning": {
   "status": "gone",
   "lost": "Bred on the Purbeck cliffs until about 1850.",
   "now": "Back in Cornwall, and thriving on the coast of Wales. The Dorset nature recovery strategy is looking at bringing it back to Purbeck.",
   "needs": "Sea cliffs and short, grazed turf, so not Hooke. It belongs in the county's story, and one day perhaps back on its coast."
  },
  "notes": "An acrobatic crow of the sea cliffs, once a familiar sight in Purbeck. Say its name 'chuff'.",
  "identification": {
   "label": "Adult",
   "text": "Glossy black, with a curved red bill and red legs."
  },
  "watchFor": [
   "A ringing 'chee-ow' call",
   "Tumbling flight with spread, fingered wings",
   "Probes short turf for insects"
  ],
  "whereInDorset": "None today. It once nested on the Purbeck coast.",
  "confusedWith": [
   {
    "id": "jackdaw",
    "tip": "A jackdaw has a grey neck, a pale eye and a short black bill."
   }
  ],
  "sources": [
   {
    "title": "Dorset Bird Club newsletter 96",
    "url": "https://dorsetbirds.co.uk/wp-content/uploads/2020/11/DBC-Newsletter-96-1mb.pdf",
    "note": "When it last bred in Dorset."
   },
   {
    "title": "Dorset Council: Nature recovery strategy, species recovery",
    "url": "https://www.dorsetcouncil.gov.uk/w/dorset-local-nature-recovery-strategy-species-recovery-supporting-document",
    "note": "The idea of a return to Purbeck."
   },
   {
    "title": "The Wildlife Trusts: Chough",
    "url": "https://www.wildlifetrusts.org/wildlife-explorer/birds/crows-and-shrikes/chough",
    "note": "Identification and where it lives now."
   }
  ]
 },
 {
  "id": "marsh-fritillary",
  "commonName": "Marsh fritillary",
  "scientificName": "Euphydryas aurinia",
  "painting": {
   "src": "assets/field-guide/paintings/marsh-fritillary.webp",
   "alt": "A painted illustration of a marsh fritillary with open wings on a devil's-bit scabious flower",
   "artist": "Illustration made with AI in the style of the Heard a Bird paintings"
  },
  "group": "butterflies-moths",
  "kind": "butterfly",
  "range": "lost",
  "onFarmMap": true,
  "returning": {
   "status": "hanging-on",
   "lost": "Its numbers in England have fallen by more than half since 1982, as flower-rich damp grassland was ploughed, drained or left ungrazed.",
   "now": "Dorset is one of its better counties, with colonies near Hooke at Powerstock Common, Bracketts Coppice and Lankham Bottom.",
   "needs": "Plenty of devil's-bit scabious, the plant its caterpillars eat, in tussocky grass that is lightly grazed. Planting scabious in the wet meadow would be a good first step."
  },
  "spot": {
   "why": "There are colonies close by, so one could wander in. It would need plenty of devil's-bit scabious to stay."
  },
  "places": [
   "wet-meadow"
  ],
  "notes": "A small, chequered butterfly like a stained-glass window. Its caterpillars live together in a silk web in late summer.",
  "identification": {
   "label": "Adult",
   "text": "Orange, cream and brown in a chequered pattern, brighter than other fritillaries, with no silver underneath."
  },
  "watchFor": [
   "Low, short flights on sunny days in late May",
   "Silk webs full of black caterpillars in September",
   "Devil's-bit scabious in damp grass"
  ],
  "months": "5-6",
  "best": "5-6",
  "seasonality": {
   "Spring": "Butterflies fly from May",
   "Summer": "Eggs, then caterpillar webs on scabious",
   "Autumn": "Webs are easiest to see in September",
   "Winter": "Small caterpillars hibernate low in the grass"
  },
  "whereInDorset": "Damp meadows and chalk downs, including Powerstock Common and Lankham Bottom.",
  "confusedWith": [
   {
    "id": "pearl-bordered-fritillary",
    "tip": "The pearl-bordered is plain orange with black spots, without the cream patches."
   }
  ],
  "sources": [
   {
    "title": "Butterfly Conservation: Caterpillar webs surge in Dorset",
    "url": "https://www.butterfly-conservation.org/news-and-blog/surge-in-caterpillar-webs-sparks-hope-for-rare-butterfly-in-dorset",
    "note": "Lankham Bottom and the national decline."
   },
   {
    "title": "Dorset Butterflies: Marsh fritillary",
    "url": "https://www.dorsetbutterflies.com/species/marsh-fritillary",
    "note": "Where and when it flies in Dorset."
   }
  ]
 },
 {
  "id": "pearl-bordered-fritillary",
  "commonName": "Pearl-bordered fritillary",
  "scientificName": "Boloria euphrosyne",
  "group": "butterflies-moths",
  "kind": "butterfly",
  "range": "lost",
  "returning": {
   "status": "gone",
   "lost": "Last seen in Dorset in 2002. It followed the woodcutters from clearing to clearing, and faded away when the cutting stopped.",
   "now": "Still found in Devon and Cornwall, south-east England, Cumbria and Scotland. Dorset's nature recovery strategy plans to study whether it could return.",
   "needs": "Sunny clearings in a wood, cut in turn so that there are always fresh violets. That is a job for a whole wood, with several owners working together."
  },
  "notes": "A butterfly of sunny woodland clearings, on the wing in spring. It thrived for as long as people were cutting the woods.",
  "identification": {
   "label": "Adult",
   "text": "Bright orange with black spots. Underneath, the hind wing has a row of seven silver pearls along the edge."
  },
  "watchFor": [
   "None live in Dorset today",
   "Dog violets in sunny clearings, where it laid its eggs"
  ],
  "whereInDorset": "None since 2002.",
  "confusedWith": [
   {
    "id": "marsh-fritillary",
    "tip": "The marsh fritillary is chequered in orange, cream and brown."
   }
  ],
  "sources": [
   {
    "title": "Dorset Butterflies: Pearl-bordered fritillary",
    "url": "https://www.dorsetbutterflies.com/species/pearl-bordered-fritillary",
    "note": "The last Dorset record."
   },
   {
    "title": "Butterfly Conservation: Pearl-bordered fritillary",
    "url": "https://www.butterfly-conservation.org/butterflies/pearl-bordered-fritillary",
    "note": "Identification, habitat and where it lives now."
   },
   {
    "title": "Dorset Council: Nature recovery strategy, species recovery",
    "url": "https://www.dorsetcouncil.gov.uk/w/dorset-local-nature-recovery-strategy-species-recovery-supporting-document",
    "note": "The plan to study a return."
   }
  ]
 },
 {
  "id": "glow-worm",
  "commonName": "Glow-worm",
  "scientificName": "Lampyris noctiluca",
  "painting": {
   "src": "assets/field-guide/paintings/glow-worm.webp",
   "alt": "A painted illustration of a glow-worm on a grass stem at night, with the tip of its tail glowing green",
   "artist": "Illustration made with AI in the style of the Heard a Bird paintings"
  },
  "group": "insects",
  "range": "lost",
  "onFarmMap": true,
  "returning": {
   "status": "hanging-on",
   "lost": "Fading from the countryside as grass is mown too often and night-time lights hide the females' glow.",
   "now": "Recorded at Powerstock Common, and at Rampisham in 1991, both close to Hooke. It may already be here, waiting for someone to look.",
   "needs": "Long grass, plenty of small snails and real darkness. The first step costs nothing: turn off the lights and take a slow walk on a warm night in June or July."
  },
  "notes": "Not a worm but a beetle. The wingless female climbs a grass stem after dark and shines a steady green light to call a mate.",
  "identification": {
   "label": "Female",
   "text": "Brown, flat and segmented, up to 25 mm long, with a bright green glow under the tip of her tail."
  },
  "watchFor": [
   "A steady green light low in the grass",
   "About an hour after sunset",
   "Warm, still nights with no moon"
  ],
  "months": "5-8",
  "best": "6-7",
  "whereInDorset": "Rough grass, old railway lines and downs, including Powerstock Common.",
  "sources": [
   {
    "title": "UK Glow Worm Survey: Dorset",
    "url": "https://glowworms.org.uk/dorset.html",
    "note": "Records at Powerstock Common and Rampisham."
   },
   {
    "title": "The Wildlife Trusts: Glow-worm",
    "url": "https://www.wildlifetrusts.org/wildlife-explorer/invertebrates/beetles/glow-worm",
    "note": "Identification and life cycle."
   }
  ]
 },
 {
  "id": "black-poplar",
  "commonName": "Black poplar",
  "scientificName": "Populus nigra subsp. betulifolia",
  "group": "plants",
  "range": "lost",
  "returning": {
   "status": "hanging-on",
   "lost": "Once common beside rivers. Floodplains were drained, and planted hybrid poplars took its place.",
   "now": "Only about 7,000 are left in the UK. Trees for Dorset has tested about 40 old trees in the county and found 14 genetically different kinds.",
   "needs": "Damp ground and space, which Hooke has. Trees for Dorset is looking for landowners with an acre or more of wet land, so this could be the first one we bring back."
  },
  "notes": "One of the rarest of our native trees, and a giant of wet meadows and riverbanks.",
  "identification": {
   "label": "Mature tree",
   "text": "A leaning trunk with deep, dark cracks and large lumps, called bosses. Branches sweep down and turn up at the tips."
  },
  "watchFor": [
   "Red male catkins in March, before the leaves",
   "Heart-shaped to triangular leaves",
   "Rough bosses on the trunk"
  ],
  "months": "all",
  "best": "3-4",
  "whereInDorset": "Scattered old trees on river plains.",
  "sources": [
   {
    "title": "Trees for Dorset: Black poplar",
    "url": "https://www.treesfordorset.co.uk/blackpopular",
    "note": "The Dorset trees, and the search for places to plant."
   },
   {
    "title": "National Trust: Saving our native black poplars",
    "url": "https://www.nationaltrust.org.uk/features/saving-our-native-black-poplars",
    "note": "How many are left, and why."
   },
   {
    "title": "The Wildlife Trusts: Black poplar",
    "url": "https://www.wildlifetrusts.org/wildlife-explorer/trees-and-shrubs/black-poplar",
    "note": "Identification."
   }
  ]
 }
]);
