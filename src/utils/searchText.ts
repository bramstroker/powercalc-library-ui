import type { Manufacturer } from "../types/PowerProfile";

/**
 * Makes terms entered the way people write them comparable with library identifiers. Diacritics
 * are folded and punctuation becomes whitespace, so `TRÅDFRI`, `color-temp` and `color_temp`
 * behave like their plain-text equivalents.
 */
export const normalizeSearchText = (value: string): string =>
  value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

export const compactSearchText = (value: string) => normalizeSearchText(value).replaceAll(" ", "");

// Retail names are search hints only. Home Assistant needs the original discovery aliases.
export const manufacturerSearchAliases = (manufacturer: Manufacturer) =>
  manufacturer.dirName === "signify" && !manufacturer.aliases.includes("Philips Hue")
    ? [...manufacturer.aliases, "Philips Hue"]
    : manufacturer.aliases;
