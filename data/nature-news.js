/* global window */

// Nature news for the section on Discover (newest three) and nature-news.html (all of it).
// Add new entries at the top, then run `node tools/check_nature_news.js`. The README has the editorial rules.
// - `date` is the day the source was published, or the meeting held, as YYYY-MM-DD.
// - `topic` is one of Rivers, Wildlife, Farming, Council.
// - `summary` is two or three factual sentences in our own words, with no opinion and no call to action.
// - `source` names who published it and `url` goes straight to that page.

window.__HOOKE_NEWS__ = [
  {
    id: "climate-nature-briefing-vote",
    date: "2026-12-11",
    topic: "Council",
    title: "Dorset Council backs a national climate and nature briefing",
    summary: "Councillors voted on 3 December to support a campaign for a live, televised briefing on climate change and nature loss, introduced by the Prime Minister. The council’s leader will write to Dorset’s MPs to say so.",
    source: "Dorset Council",
    url: "https://www.dorsetcouncil.gov.uk/news/dorset-council-backs-national-call-for-emergency-climate-and-nature-briefing",
  },
  {
    id: "land-managed-for-nature",
    date: "2026-12-10",
    topic: "Wildlife",
    title: "How much of Dorset is looked after for nature?",
    summary: "About 23,379 hectares had been recorded by the end of 2025/26, against a goal of 79,000 by 2030. A council report says reaching it needs far more work on the ground, and better records of what people already do.",
    source: "Dorset Council progress report",
    url: "https://moderngov.dorsetcouncil.gov.uk/documents/s55538/Climate%20Nature%20Progress%20Report%20-%20Autumn-Winter%2026.pdf",
  },
  {
    id: "wareham-arc",
    date: "2026-12-09",
    topic: "Wildlife",
    title: "A 20-year nature project around Wareham moves closer",
    summary: "Dorset Council has agreed to manage the money for the Wareham Arc, a plan to restore heath, forest and wetland across about 3,300 hectares. It depends on government funding, which is still being negotiated, with a decision expected in 2027.",
    source: "Swanage News",
    url: "https://www.swanage.news/wareham-forest-set-to-get-millions-in-funding-to-restore-nature/",
  },
  {
    id: "beavers-bovine-tb",
    date: "2026-11-27",
    topic: "Rivers",
    title: "Bovine TB found in two wild beavers",
    summary: "The two animals, found dead in south-west England, are the first known cases in UK beavers. Officials say there is no evidence that beavers raise the risk to livestock. Natural England will wait a short while before reopening applications for new wild releases.",
    source: "Natural England",
    url: "https://naturalengland.blog.gov.uk/2026/11/27/wildlife-surveillance-identifies-isolated-btb-cases-in-wild-beavers-in-south-west-england/",
  },
  {
    id: "sfi-2027-applications",
    date: "2026-11-20",
    topic: "Farming",
    title: "Nature payments for farmers won’t be first come, first served",
    summary: "The government says England’s Sustainable Farming Incentive will choose applicants differently in 2027. The last round, in September, closed within hours of opening. The new method and opening date haven’t been announced.",
    source: "FarmingUK",
    url: "https://www.farminguk.com/news/defra-scraps-first-come-first-served-sfi-applications-for-2027_69516.html",
  },
];
