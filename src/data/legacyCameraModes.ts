import type { PowerModes } from "../types/PowerProfile";

// Reviewed against profile_library/tp-link/{model}/model.json in December 2026.
// Remove once these four catalogue revisions have been replaced by profiles with power_modes.
// A changed calculation can affect updated_at without affecting the public catalogue hash.
export const legacyCameraModes: Record<string, PowerModes | undefined> = {
  "C120/244f3fded2b28d321df5360339630aaa/2026-10-01T13:07:45": {
    description:
      "Night vision uses infrared LEDs. In Auto, the profile uses the position of the sun to estimate when they are on. Privacy mode takes priority over the spotlight.",
    states: {
      Day: 2.3,
      Infrared: 3.2,
      Privacy: 2.1,
    },
    spotlight: {
      Spotlight: [2.54, 2.67, 3.07, 3.46, 3.89],
    },
    spotlight_note:
      "The spotlight replaces the infrared LEDs. The camera may take about 30 seconds to report a change.",
  },
  "C125/c3c8b0a1e59cd651db1e2d00b33ca85b/2026-09-24T18:54:26": {
    description:
      "Night vision switches on the infrared LEDs. In Auto, the profile uses the position of the sun to estimate when they are on. Privacy mode closes the lens and turns off the sensor and infrared LEDs.",
    states: {
      Day: 2.23,
      Infrared: 3.32,
      Privacy: 1.95,
    },
  },
  "C320WS/0ce1a9f3de9646c3da3cdba734911228/2026-12-14T15:39:24": {
    description:
      "Auto uses the position of the sun to estimate night vision. Smart mode uses the infrared reading at night when the spotlight is off.",
    states: {
      Day: 2.37,
      Infrared: 3.22,
      "Full color": 3.13,
      Smart: 3.22,
      Privacy: 2.08,
    },
    spotlight: {
      Infrared: [3.02, 2.85, 3.04, 3.31, 3.8],
      "Full color": [2.64, 2.74, 3.07, 3.34, 3.75],
      Smart: [2.67, 2.75, 3.18, 3.34, 3.75],
    },
    spotlight_note:
      "In privacy mode the camera uses 2.75 W with the spotlight on. Smart levels 4 and 5 use estimates from full color mode.",
  },
  "C510W/01ad7da2275008f08dfeedac07a11d53/2026-12-26T09:08:20": {
    description:
      "Night vision changes the camera’s power draw. Auto uses the day reading unless you select a night assumption. Pan and tilt motors are excluded and can draw considerably more power while moving.",
    states: {
      Day: 1.69,
      Infrared: 3,
      "Full color": 3.02,
      Smart: 3.03,
      Privacy: 1.55,
    },
    spotlight: {
      Day: [2.01, 2.19, 2.58, 2.87, 3.4],
      Infrared: [1.98, 2.2, 2.47, 2.85, 3.34],
      "Full color": [2.04, 2.18, 2.49, 2.89, 3.41],
      Smart: [2, 2.19, 2.41, 2.92, 3.42],
    },
    spotlight_note:
      "In privacy mode with the spotlight on, the profile uses about 3.30 W at every level.",
  },
};
