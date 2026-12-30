const summary = (finding, details) => ({ finding, description: finding + " " + details });

// Keep the directory, article metadata and sitemap independent of the live library refresh.
export const studies = {
  bulbs: {
    path: "/research/smart-bulb-standby-power",
    published: "2026-12-29",
    modified: "2026-12-30",
    file: "smart-bulbs-2026-12.csv",
    label: "Smart bulb study",
    title: "How much electricity do smart bulbs use when turned off?",
    ...summary(
      "Across 200 smart bulbs, median standby power was 0.31 W.",
      "See when a bulb uses more energy waiting than lighting a room and download the measurements.",
    ),
  },
  plugs: {
    path: "/research/smart-plug-standby-power",
    published: "2026-12-27",
    modified: "2026-12-30",
    file: "smart-plugs-2026-12.csv",
    label: "Smart plug study",
    title: "How much electricity does a smart plug use?",
    ...summary(
      "Across 57 smart plugs, median power was 0.378 W off and 0.91 W on.",
      "Compare Zigbee and Wi-Fi, see when a timer saves energy and download the readings.",
    ),
  },
  ratings: {
    path: "/research/smart-bulb-rated-vs-measured-power",
    published: "2026-11-30",
    modified: "2026-12-30",
    file: "bulb-ratings-2026-11.csv",
    label: "Bulb wattage study",
    title: "Do smart bulbs draw their rated wattage?",
    ...summary(
      "For 165 of 200 smart bulbs, peak power was within 10% of the rated wattage.",
      "See how much readings varied among bulbs with the same rating.",
    ),
  },
  speakers: {
    path: "/research/smart-speaker-standby-power",
    published: "2026-10-31",
    modified: "2026-12-30",
    file: "smart-speakers-2026-10.csv",
    label: "Smart speaker study",
    title: "How much power do smart speakers use in standby?",
    ...summary(
      "Across 31 smart speakers, median standby power was 2 W.",
      "See how listening time affects the share of electricity used between songs.",
    ),
  },
};

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });
export const studyDate = (date) => dateFormat.format(new Date(date));
