/* global window */

// Events at the farm, for the page at events.html. Newest first.
//
// To add one, copy an entry to the top of the list and change:
// - `id`: the end of its web address, such as hooke.farm/events#scything-day-2023. Don't change it later.
// - `date`: as people read it. `short` is the month and year for the list at the top of the page.
// - `title`, with `accent` in italics, and `name` for the list at the top.
// - `lead`: what happened, in a couple of sentences. `more` holds any further paragraphs.
// - `facts` (optional): short lines beside the story, as [label, text].
// - `quote` (optional): someone's exact words, who said them and a link to where.
// - `photo`: the large picture. `photos` is the strip below it. Put them in assets/events/ and give their width and height.
//   Every photo needs `alt`, which describes it for people who can't see it. `caption` is optional.
// - `programme` (optional): lists of who and what was there, as [name, detail]. Leave `detail` out if there's nothing to add.
// - `stories` (optional): films and articles, by their `id` in data/content-data.js.
//
// Then change the ?v= on this file in events.html, so returning visitors see it.

window.HOOKE_EVENTS = [
  {
    id: "wilding-weekend-2024",
    date: "15–16 June 2024",
    short: "June 2024",
    name: "Third Wilding Weekend",
    title: "The third",
    accent: "Wilding Weekend",
    lead: "Hundreds of people came to the last of the Wilding Weekends. They toured the nine acres, went looking for bees and met the moths that had been caught the night before.",
    more: [
      "There were talks to hear, bee-friendly plants and books to take home, and cakes to eat. There was also a giant puppet show, with a planet-saving twist.",
    ],
    facts: [
      ["Raised money for", "National Garden Scheme charities, Butterfly Conservation, the Bumblebee Conservation Trust and the Dorset Mammal Group"],
    ],
    quote: {
      text: "I’m relieved not to be doing it again – it was hard work and the constant threat of bad weather! But I’m proud of what we achieved.",
      by: "Julia Hailes, June 2025",
      url: "https://www.youtube.com/watch?v=5vOnRAyNWIw",
    },
    photo: { src: "./assets/events/2024-hen-house-tour.webp", width: 1200, height: 800, alt: "A line of visitors on a tour through the long grass, with bunting and the thatched hen house behind them." },
    photos: [
      { src: "./assets/events/2024-kate-rawles.webp", width: 1050, height: 700, alt: "A speaker with a microphone raises an arm in front of a row of listeners and a dog.", caption: "Kate Rawles on cycling through South America" },
      { src: "./assets/events/2024-garden-path.webp", width: 933, height: 700, alt: "Visitors follow a path through tall grasses, daisies and foxgloves.", caption: "Through the garden" },
      { src: "./assets/events/2024-bumblebee-stand.webp", width: 1050, height: 700, alt: "A woman in a straw hat holds a net behind a stall with a sign for a bumblebee safari.", caption: "Ruby Cole on the Bumblebee Conservation Trust stand" },
      { src: "./assets/events/2024-globe.webp", width: 1050, height: 700, alt: "Performers with a bearded puppet and a large globe in front of the turquoise Clipper Teas caravan, with children watching.", caption: "The puppet show, beside the tea caravan" },
      { src: "./assets/events/2024-elsa-kent.webp", width: 1200, height: 424, alt: "A speaker in an orange jumper talks to a crowd standing in the yard.", caption: "Elsa Kent on her osprey project in Devon" },
    ],
    programme: [
      {
        title: "Talks",
        items: [
          ["Kate Rawles", "Cycling 8,000 miles through South America on a bamboo bike"],
          ["Elsa Kent", "Her osprey project in Devon"],
          ["Trewin Restorick", "Gardening without peat, from Sizzle"],
          ["Sam Rose", "Rewilding and farming, from West Dorset Wilding"],
          ["Julie Leah", "The Great Big Dorset Hedge"],
        ],
      },
      {
        title: "Stalls",
        items: [
          ["Butterfly Conservation"], ["Bumblebee Conservation Trust"], ["Dorset Mammal Group"], ["Dorset Wildlife Trust"],
          ["West Dorset Wilding"], ["Bee Happy Plants & Seeds"], ["Bridport Book Shop"],
        ],
      },
      {
        title: "Food and fun",
        items: [
          ["Mello View", "Local lunches"],
          ["Clipper Teas caravan", "Its takings went to the charities"],
          ["Puppet Back Up", "Giant puppets on the Sunday"],
        ],
      },
    ],
    stories: ["featured-5vOnRAyNWIw", "blog-no-more-ww-jun25"],
  },
  {
    id: "scything-day-2023",
    date: "September 2023",
    short: "September 2023",
    name: "Scything day",
    title: "The scything",
    accent: "day",
    lead: "Andi Rickard, the first woman to become national scything champion, brought a team of scythers to cut the meadows by hand. They found several harvest mouse nests in the grass and left them whole.",
    more: [
      "Many of them had learnt at Andi’s Somerset Scythe School. It was the first time the farm had been scythed, and the knapweed and docks were tough, so there was a lot of stopping to sharpen blades. One helper brought an accordion.",
      "Cutting in autumn clears the coarse grasses and docks, which lets the next year’s wildflowers through.",
    ],
    facts: [["Led by", "Andi Rickard, eleven times ladies’ champion"]],
    quote: {
      text: "Our scything day was joyous.",
      by: "Julia Hailes, October 2023",
      url: "https://juliahailes.com/why-do-scything-wilding-go-hand-in-hand-oct23/",
    },
    photo: { src: "./assets/events/2023-scything-start.webp", width: 1400, height: 1050, alt: "Scythers gather on the terrace in the sun, some already holding their scythes.", caption: "Getting ready on the terrace" },
    photos: [
      { src: "./assets/events/2023-scything-two.webp", width: 720, height: 290, alt: "Two people scythe side by side in tall brown knapweed.", caption: "Into the knapweed" },
      { src: "./assets/events/2023-scything-blade-low.webp", width: 402, height: 512, alt: "A scyther in a sun hat bends low to sweep the blade through long grass." },
      { src: "./assets/events/2023-scything-knapweed.webp", width: 424, height: 520, alt: "A man in a yellow T-shirt and flat cap stands waist deep in seed heads, holding a scythe." },
      { src: "./assets/events/2023-scything-bank.webp", width: 592, height: 330, alt: "A man scythes a grassy bank, leaving a neat curve of cut grass." },
      { src: "./assets/events/2023-scything-gloves.webp", width: 280, height: 570, alt: "A woman in green gloves holds a long wooden handle among the cut stems." },
    ],
    stories: ["ww-7NclmBEJoOk", "blog-scything-oct23"],
  },
  {
    id: "wilding-weekend-2023",
    date: "17–18 June 2023",
    short: "June 2023",
    name: "Second Wilding Weekend",
    title: "The second",
    accent: "Wilding Weekend",
    lead: "Stalls and speakers filled the yard under strings of bright bunting. Jamie led tours in his kilt, setting off along the Sweet Track through the water meadow.",
    more: [
      "On the Saturday night, visitors stood by the Bat Egg and watched bats swoop around it. The moths trapped after dark were on show the next day. The bunting came from Bushbells, who make it from offcuts of kikoy cloth and support schools in Kenya.",
    ],
    facts: [
      ["Raised money for", "National Garden Scheme charities and Operation Future Hope, which brings rewilding to schools"],
      ["Sponsored by", "Clipper Teas and Ecotone"],
    ],
    quote: {
      text: "It was wonderful. Our Wilding Weekend this year was even better than the first one held in 2022.",
      by: "Julia Hailes, August 2023",
      url: "https://www.youtube.com/watch?v=cYCYuGORszg",
    },
    photo: { src: "./assets/events/2023-yard.webp", width: 1080, height: 483, alt: "Visitors walk between green and blue stalls in the farmyard, with bunting above and a tea caravan to one side." },
    photos: [
      { src: "./assets/events/2023-jamie.webp", width: 1050, height: 700, alt: "Jamie rides a bicycle through long meadow grass in an orange kilt.", caption: "Jamie Macdonald, dressed for leading tours" },
      { src: "./assets/events/2023-bat-egg.webp", width: 706, height: 570, alt: "Visitors stand beside the Bat Egg, a dry stone egg more than twice their height.", caption: "The Bat Egg, when it was whole" },
      { src: "./assets/events/2023-bee-happy.webp", width: 1050, height: 700, alt: "A woman in a green Bee Happy T-shirt holds a potted plant in front of a stall full of them.", caption: "Sarah Holdsworth of Bee Happy Plants & Seeds" },
      { src: "./assets/events/2023-kate-and-lesley.webp", width: 640, height: 700, alt: "Two women smile over an open book at a stall.", caption: "Kate Rawles and Lesley Malpas" },
      { src: "./assets/events/2023-cakes.webp", width: 1050, height: 700, alt: "Hattie and Monty lean together behind trays of doughnuts and brownies.", caption: "Hattie Lockwood and Monty Bryant on cakes" },
      { src: "./assets/events/2023-books.webp", width: 936, height: 661, alt: "Two women sit behind a table piled with books about nature.", caption: "Di Gallagher and Tricia Walsh on books" },
      { src: "./assets/events/2023-adam-and-rachael.webp", width: 989, height: 700, alt: "Two photographs side by side: Adam in the meadow with a butterfly net, and Rachael among foxgloves.", caption: "Adam Gale, Head of Wilding, and gardener Rachael Moss" },
    ],
    programme: [
      {
        title: "Tours",
        items: [
          ["Around the farm", "With Jamie Macdonald and Andrew George of Wessex Wilding"],
          ["Bees", "With John Butler, Bumblebee Conservation Trust"],
          ["Bats and moths after dark", "With the Dorset Bat Group"],
          ["Ponds and wetland", "With Amphibian and Reptile Conservation"],
        ],
      },
      {
        title: "Talks",
        items: [
          ["Julia Hailes", "What has and hasn’t worked at Hooke"],
          ["Lesley Malpas", "Rewilding schools, from Operation Future Hope"],
          ["Tom Brereton", "West Dorset Wilding"],
          ["Daisy Meadowcroft", "Dorset Wildlife Trust"],
          ["Julian Matthews", "Real Wild Estates"],
          ["Julie Leah", "The Great Big Dorset Hedge"],
          ["Trewin Restorick", "Gardening without peat, from Sizzle"],
        ],
      },
      {
        title: "Stalls",
        items: [
          ["Butterfly Conservation"], ["Dorset Mammal Group"], ["Bee Happy Plants & Seeds"], ["Bridport Book Shop"], ["Clipper Teas van"],
          ["Cakes", "Run by Hattie Lockwood and Monty Bryant"],
        ],
      },
    ],
    stories: ["ww-hTknDjRNTSA", "ww-cYCYuGORszg", "ww-HBiSTHp_RK8", "blog-our-wilding-weekend-was-wonderful-jun23"],
  },
  {
    id: "wilding-weekend-2022",
    date: "11–12 June 2022",
    short: "June 2022",
    name: "First Wilding Weekend",
    title: "The first",
    accent: "Wilding Weekend",
    lead: "Hooke opened its gate through the National Garden Scheme, the first garden the scheme had included mainly for its wilding rather than its borders and lawns.",
    more: [
      "Visitors wandered past the Bat Egg, the standing stones and the hen house, and climbed up to the Giant Chair. John Butler of the Bumblebee Conservation Trust took people out to look for bees, and on a sunny day there were too many to count.",
      "Butterfly Conservation had caught moths overnight to show everyone. One got away and was eaten by a bird on the spot.",
    ],
    photo: { src: "./assets/events/2022-giant-chair.webp", width: 1400, height: 933, alt: "Visitors climb the stepping stones to the Giant Chair, with daisies and purple flowers in front." },
    photos: [
      { src: "./assets/events/2022-bee-happy.webp", width: 885, height: 700, alt: "A woman in a sun hat speaks in front of a yellow Bee Happy Plants and Seeds banner.", caption: "Which flowers feed bees, with Bee Happy Plants & Seeds" },
      { src: "./assets/events/2022-speaker.webp", width: 1050, height: 700, alt: "A man in a white hat talks into a microphone in the farmyard.", caption: "Talks in the yard" },
      { src: "./assets/events/2022-pink-moth.webp", width: 454, height: 377, alt: "A bright pink and gold moth sits on a fingertip.", caption: "A visitor from the moth trap" },
      { src: "./assets/events/2022-lunch.webp", width: 933, height: 700, alt: "Visitors eat and talk at long tables in the courtyard, under bunting.", caption: "Lunch in the courtyard" },
      { src: "./assets/events/2022-hen-house.webp", width: 1050, height: 700, alt: "Two visitors walk through the flowers below the thatched hen house.", caption: "Past the hen house" },
      { src: "./assets/events/2022-hawk-moth.webp", width: 678, height: 687, alt: "A large moth with a pink and black striped body rests on a piece of bark.", caption: "A hawk-moth on show" },
      { src: "./assets/events/2022-julia-and-jamie.webp", width: 1050, height: 700, alt: "Julia and Jamie stand in the meadow, surrounded by tall grasses and purple flowers.", caption: "Julia Hailes and Jamie Macdonald in the meadow" },
      { src: "./assets/events/2022-plant-buyer.webp", width: 1050, height: 700, alt: "A smiling visitor holds a potted plant and a book about gardening for bumblebees.", caption: "Something for the bumblebees at home" },
    ],
    programme: [
      {
        title: "Stalls",
        items: [
          ["Bee Happy Plants & Seeds", "Peat-free plants"], ["Butterfly Conservation", "Moths from the night before"], ["Bumblebee Conservation Trust", "Bee walks"],
          ["Hollis Mead Dairy", "Milk, yoghurt and cheese from cows grazing nearby"], ["Bird boxes", "And other things made from wood"],
        ],
      },
    ],
    stories: ["ww-A7Wg3MJ4b7Y", "ww-8_xMAAbjcaw", "blog-wild-about-wilding-jan23"],
  },
];
