import { annualKwh, median, type ComparisonGroup } from "./energy";
import { numberFormat } from "./formatters";

type Reading = {
  watts: number;
  cohort?: string;
  deviceSpecs?: { formFactor?: string };
};

// Describe the same full sample in the static page and in the search snippet. Filtered
// results and a visitor's tariff affect only the interactive comparison below it.
export const comparisonSummary = (group: ComparisonGroup, readings: Reading[]) => {
  const sample =
    group === "network-devices"
      ? readings.filter((row) => row.deviceSpecs?.formFactor === "router")
      : readings;
  const count = sample.length;
  if (count < 3) return null;
  const watts = median(sample.map((row) => row.watts))!;
  const power = numberFormat.format(watts) + " W";
  const yearly = annualKwh(watts).toFixed(2) + " kWh";
  switch (group) {
    case "zigbee-bulbs":
      return `Across ${count} Zigbee bulbs, median standby power was ${power}. Ten bulbs at that draw for 20 hours a day would use ${annualKwh(watts * 10, 20).toFixed(2)} kWh a year in standby.`;
    case "wifi-vs-zigbee-bulbs": {
      const radio = (name: string) => {
        const values = sample.filter((row) => row.cohort === name).map((row) => row.watts);
        return values.length >= 3
          ? `${numberFormat.format(median(values)!)} W for ${values.length} ${name} bulbs`
          : null;
      };
      const wifi = radio("Wi-Fi"),
        zigbee = radio("Zigbee");
      return wifi && zigbee ? `At 230 V, median standby power was ${wifi} and ${zigbee}.` : null;
    }
    case "hue-gu10":
      return `Median standby power was ${power} across ${count} Philips Hue GU10 profiles. Four spots at that draw for 18 hours a day would use ${annualKwh(watts * 4, 18).toFixed(2)} kWh a year in standby.`;
    case "ikea-tradfri":
      return `Across ${count} IKEA TRÅDFRI bulbs, median standby power was ${power}. A bulb left in standby at that draw all year would use ${yearly}.`;
    case "smart-led-strips":
      return `Across ${count} smart LED strips at 230 V, median standby power was ${power}. A strip at that draw for 20 hours a day would use ${annualKwh(watts, 20).toFixed(2)} kWh a year in standby.`;
    case "e27-filament-bulbs":
      return `Median standby power was ${power} across ${count} E27 smart filament bulbs at 230 V. One bulb left in standby at that draw all year would use ${yearly}.`;
    case "e14-candle-bulbs":
      return `Across ${count} E14 smart candle bulbs at 230 V, median standby power was ${power}. Six bulbs at that draw for 20 hours a day would use ${annualKwh(watts * 6, 20).toFixed(2)} kWh a year in standby.`;
    case "soundbars":
      return `Median standby power was ${power} across ${count} soundbars. At that draw for 20 idle hours a day, one soundbar would use ${annualKwh(watts, 20).toFixed(2)} kWh a year in standby.`;
    case "sonos-speakers":
      return `Median standby power was ${power} across ${count} Sonos speakers. A stereo pair at that draw for 22 idle hours a day would use ${annualKwh(watts * 2, 22).toFixed(2)} kWh a year between sessions.`;
    case "shelly":
      return `Across ${count} Shelly in-wall switches at 230 V, median power with the output off was ${power}. That works out to ${yearly} per switch left off all year.`;
    case "network-devices":
      return `The ${count} router profiles measured at 230 V had a median draw of ${power}. A router running continuously at that draw uses ${yearly} a year.`;
    default:
      return null;
  }
};
