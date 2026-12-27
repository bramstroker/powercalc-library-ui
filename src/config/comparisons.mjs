export const STUDY_PATH = "/research/smart-plug-standby-power";

export const comparisons = {
  "smart-plugs": {
    label: "Smart plugs",
    title: "Smart plug power consumption",
    description:
      "Compare how much power smart plugs use with the switch on and off. Estimate the annual cost of the plug itself, excluding connected appliances.",
    note: "Only plug profiles with a known mains voltage and both power readings are included.",
  },
  "zigbee-vs-wifi": {
    label: "Zigbee vs Wi-Fi",
    title: "Zigbee vs Wi-Fi smart plug power consumption",
    description:
      "Compare 230 V plugs on the same switching schedule. The figures cover the plug itself and exclude appliances, routers and hubs.",
    note: "Groups use the listed connectivity. Plugs supporting both radios, known copies and estimated readings are excluded. Differences in hardware, metering and indicators also affect power use.",
  },
  "smart-bulbs": {
    label: "Smart bulbs",
    title: "Which smart bulbs use the least standby power?",
    description:
      "Rank smart bulbs by the electricity they use when the light is off but the socket is still powered. Filter by fitting and connectivity to find alternatives.",
    note: "Only profiles classified as bulbs are included. Spotlights, strips and integrated fixtures are separate form factors. Compare similar brightness and colour capabilities before choosing a replacement.",
  },
  "ikea-vs-hue": {
    label: "IKEA vs Philips Hue",
    title: "IKEA vs Philips Hue bulb standby power",
    description:
      "Compare IKEA and Philips Hue bulbs with the light switched off in the app. Select the same socket and mains voltage to narrow the comparison.",
    note: "Each model counts once per brand. The mix of generations, brightness levels and radios varies by brand. The figures exclude any bridge.",
  },
  "philips-hue": {
    label: "Philips Hue",
    title: "Philips Hue light power consumption",
    description:
      "See what Philips Hue bulbs, strips and fixtures draw in standby and at maximum power. Filter by light type or socket to compare similar devices.",
    note: "Peak power is the maximum in the profile. Actual use while lit varies with brightness and colour. Standby and annual figures exclude the Hue Bridge.",
  },
  "robot-vacuums": {
    label: "Robot vacuums",
    title: "Robot vacuum standby power when docked",
    description:
      "Compare the power used by a fully charged robot vacuum and its dock between cleaning sessions. Estimate the annual cost at your electricity price.",
    note: "We use the docked idle value from each profile. The standby field can refer to an empty dock. Cleaning, active charging, washing and drying are excluded.",
  },
  "echo-vs-nest": {
    label: "Echo vs Nest",
    title: "Amazon Echo vs Google Nest standby power",
    description:
      "Compare standby power and annual electricity costs for Amazon Echo and Google Nest speakers and displays. Playback and other active use are excluded.",
    note: "Display settings and connected accessories can affect standby use.",
  },
};
