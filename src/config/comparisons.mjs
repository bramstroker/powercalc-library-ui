export const comparisons = {
  "smart-plugs": {
    section: "Smart plugs and switches",
    label: "Smart plugs",
    title: "Smart plug power consumption",
    description:
      "Compare how much power smart plugs use with the switch on and off. Estimate the annual cost of the plug itself, excluding connected appliances.",
    note: "Only plug profiles with a known mains voltage and both power readings are included.",
  },
  "zigbee-vs-wifi": {
    section: "Smart plugs and switches",
    label: "Zigbee vs Wi-Fi",
    title: "Zigbee vs Wi-Fi smart plug power consumption",
    description:
      "Compare 230 V plugs on the same switching schedule. The figures cover the plug itself and exclude appliances, routers and hubs.",
    note: "Groups use the listed connectivity. Plugs supporting both radios, known copies and estimated readings are excluded. Differences in hardware, metering and indicators also affect power use.",
  },
  "smart-bulbs": {
    section: "Lighting",
    label: "Smart bulbs",
    title: "Which smart bulbs use the least standby power?",
    description:
      "Rank smart bulbs by the electricity they use when the light is off but the socket is still powered. Filter by fitting and connectivity to find alternatives.",
    note: "Only profiles classified as bulbs are included. Spotlights, strips and integrated fixtures are separate form factors. Compare similar brightness and colour capabilities before choosing a replacement.",
  },
  "ikea-vs-hue": {
    section: "Lighting",
    label: "IKEA vs Philips Hue",
    title: "IKEA vs Philips Hue bulb standby power",
    description:
      "Compare IKEA and Philips Hue bulbs with the light switched off in the app. Select the same socket and mains voltage to narrow the comparison.",
    note: "Each model counts once per brand. The mix of generations, brightness levels and radios varies by brand. The figures exclude any bridge.",
  },
  "philips-hue": {
    section: "Lighting",
    label: "Philips Hue",
    title: "Philips Hue light power consumption",
    description:
      "See what Philips Hue bulbs, strips and fixtures draw in standby and at maximum power. Filter by light type or socket to compare similar devices.",
    note: "Peak power is the maximum in the profile. Actual use while lit varies with brightness and colour. Standby and annual figures exclude the Hue Bridge.",
  },
  "zigbee-bulbs": {
    section: "Lighting",
    label: "Zigbee bulbs",
    title: "Zigbee bulb standby power consumption",
    description:
      "See how much electricity Zigbee bulbs use while off in the app. Filter by socket and mains voltage, then check the annual cost per bulb.",
    note: "The table covers bulbs with Zigbee listed among their supported connections. Profiles may also support other radios. A coordinator or bridge draws power separately.",
  },
  "wifi-vs-zigbee-bulbs": {
    section: "Lighting",
    label: "Wi-Fi vs Zigbee bulbs",
    title: "Wi-Fi vs Zigbee bulb standby power",
    description:
      "Compare median standby power for 230 V bulbs with Wi-Fi or Zigbee. Choose a socket to compare bulbs that fit the same lamp.",
    note: "Each bulb lists one of the two radios. Other connections may be present. The groups differ in brightness, age and hardware, so the gap cannot be attributed to the radio alone. Router and hub power are excluded.",
  },
  "hue-gu10": {
    section: "Lighting",
    label: "Philips Hue GU10",
    title: "Philips Hue GU10 power consumption",
    description:
      "Compare standby and maximum power for Philips Hue GU10 spotlights. Estimate what it costs to keep each spotlight ready for the next command.",
    note: "We include Hue profiles with GU10 in both the product name and socket specification to avoid mixing individual spots with multi-lamp fixtures. Maximum power depends on brightness and colour. Bridge use is excluded.",
  },
  "ikea-tradfri": {
    section: "Lighting",
    label: "IKEA TRÅDFRI bulbs",
    title: "IKEA TRÅDFRI bulb power consumption",
    description:
      "Compare IKEA TRÅDFRI bulbs by fitting, standby draw and maximum power. Check the model code to distinguish generations sold under the same name.",
    note: "Only IKEA bulbs and candle bulbs in the TRÅDFRI range are included. Maximum power is the highest draw in the profile. The figures exclude gateway and driver profiles.",
  },
  "smart-led-strips": {
    section: "Lighting",
    label: "Smart LED strips",
    title: "Smart LED strip power consumption in standby",
    description:
      "Compare smart LED strips with the lights switched off in the app. Check standby watts, peak power and the annual cost of leaving each strip plugged in.",
    note: "We use strip profiles measured at 230 V. The watts apply to the tested setup. Check its length and extensions before comparing peak draw. Annual costs cover standby only.",
  },
  "e27-filament-bulbs": {
    section: "Lighting",
    label: "E27 filament bulbs",
    title: "E27 smart filament bulb power consumption",
    description:
      "Compare standby and maximum power for smart filament bulbs with an E27 base. Find the cost of keeping a decorative lamp ready to switch on.",
    note: "Only filament bulbs with an E27 fitting measured at 230 V are included. A large globe and a small Edison bulb may fit the same lamp. Check their light output in lumens before comparing peak watts.",
  },
  "e14-candle-bulbs": {
    section: "Lighting",
    label: "E14 candle bulbs",
    title: "E14 smart candle bulb standby power",
    description:
      "Compare E14 smart candle bulbs for a chandelier or wall light. See how the standby draw of one bulb adds up across a multi-bulb fitting.",
    note: "We include candle-shaped E14 bulbs measured at 230 V. The table shows one bulb. For a chandelier with identical bulbs, multiply the annual figure by the number of sockets in use. Bridge power is excluded.",
  },
  soundbars: {
    section: "Speakers and displays",
    label: "Soundbars",
    title: "How much power does a soundbar use in standby?",
    description:
      "Compare the electricity soundbars use between TV sessions. Filter by mains voltage and estimate annual standby costs for individual models.",
    note: "We use the standby reading from each soundbar profile with a known mains voltage. Some contributors measured at mute or zero volume. Check the measurement notes before estimating the cost of a full home theatre setup.",
  },
  "sonos-speakers": {
    section: "Speakers and displays",
    label: "Sonos speakers",
    title: "Sonos speaker standby power consumption",
    description:
      "How much electricity does a Sonos speaker use between listening sessions? Compare idle watts and annual running costs for individual speakers.",
    note: "Only Sonos profiles classified as speakers are included. Soundbars, subwoofers and amplifiers are separate devices. Playback and any additional speakers are excluded.",
  },
  shelly: {
    section: "Smart plugs and switches",
    label: "Shelly in-wall switches",
    title: "Shelly relay power consumption with the switch off",
    description:
      "Compare what 230 V Shelly in-wall switches draw while the output is off. Estimate the electricity used by the switch itself between activations.",
    note: "Only in-wall smart switches with a 230 V reading are included. Dimmers, plug-in modules and DIN rail devices are excluded. Firmware, Wi-Fi signal and eco mode can affect the result.",
  },
  "network-devices": {
    section: "Network devices and appliances",
    label: "Network devices",
    title: "Router and network device power consumption",
    description:
      "See how much electricity a router, repeater, switch or bridge uses when left on all year. Choose a device type and enter your electricity price.",
    note: "We include 230 V network profiles with a single fixed power value. Traffic, connected equipment and wireless settings can change actual consumption. Compare devices that perform the same task.",
  },
  "robot-vacuums": {
    section: "Network devices and appliances",
    label: "Robot vacuums",
    title: "Robot vacuum standby power when docked",
    description:
      "Compare the power used by a fully charged robot vacuum and its dock between cleaning sessions. Estimate the annual cost at your electricity price.",
    note: "Standby covers the fully charged robot and idle station together. It excludes active charging, cleaning, emptying, washing and drying.",
  },
  "echo-vs-nest": {
    section: "Speakers and displays",
    label: "Echo vs Nest",
    title: "Amazon Echo vs Google Nest standby power",
    description:
      "Compare standby power and annual electricity costs for Amazon Echo and Google Nest speakers and displays. Playback and other active use are excluded.",
    note: "Display settings and connected accessories can affect standby use.",
  },
};
