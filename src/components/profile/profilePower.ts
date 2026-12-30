import { type DownloadLink, subProfileLinks } from "../../api/profileDetails.api";
import { CalculationStrategy } from "../../types/CalculationStrategy";
import type { PowerProfile } from "../../types/PowerProfile";
import { hasSwitchStates } from "../../utils/energy";

import { record } from "./powerStates";

type Config = Record<string, unknown>;
export type Variant = { name: string; url?: string };
export type ProfilePower = {
  base: Config;
  graphFiles?: DownloadLink[];
  variants: Variant[];
  initial?: { name: string; config: Config };
};

export const needsProfileConfig = (profile: PowerProfile) =>
  profile.subProfileCount > 0 ||
  (!hasSwitchStates(profile) && profile.calculationStrategy !== CalculationStrategy.LUT);

export const profileVariants = (files: DownloadLink[]): Variant[] => {
  const models = subProfileLinks(files);
  const variants = new Map<string, Variant>();
  for (const { path, url } of models) {
    const [name, file] = path.split("/");
    if (name && file === "model.json") variants.set(name, { name, url });
  }
  // Some lightstrip lengths only provide lookup tables and share the base model.
  for (const { path } of files) {
    const [name, file] = path.split("/");
    if (
      name &&
      /^(brightness|color_temp|hs|effect)\.csv(\.gz)?$/u.test(file) &&
      !variants.has(name)
    )
      variants.set(name, { name });
  }
  return [...variants.values()];
};

export const selectVariant = (variants: Variant[], base?: Config, requested?: string | null) => {
  const preferred = record(base?.sub_profile_select).default;
  return (
    variants.find(({ name }) => name === requested) ??
    variants.find(({ name }) => name === preferred) ??
    // A strip without an explicit default uses its standard length before extensions.
    variants.find(({ name, url }) => !url && name === "standard_length") ??
    variants[0]
  );
};
