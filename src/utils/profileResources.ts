import type { PowerProfile } from "../types/PowerProfile";

import { productUrlLabel } from "./profilePresentation";

type Device = Pick<PowerProfile, "manufacturer" | "modelId" | "deviceSpecs" | "productUrl">;

export type ResourceLink = { name: string; description: string; href: string };

// Prerender only the matching URLs. The catalogue chunk is needed in the browser
// only for a live Zigbee profile added after the last static build.
export const profileResources = async (profile: Device): Promise<ResourceLink[]> => {
  const links = [];
  if (profile.deviceSpecs?.connectivity?.includes("zigbee")) {
    const { default: resources } = await import("../config/profileResources.json");
    const zigbee2mqtt: Record<string, string> = resources.zigbee2mqtt;
    const blakadder: Record<string, string> = resources.blakadder;
    const key = `${profile.manufacturer.dirName}/${profile.modelId}`;
    if (zigbee2mqtt[key]) {
      links.push({
        name: "Zigbee2MQTT",
        description: "Pairing and configuration",
        href: `https://www.zigbee2mqtt.io/devices/${zigbee2mqtt[key]}.html`,
      });
    }
    if (blakadder[key]) {
      links.push({
        name: "Blakadder",
        description: "Zigbee compatibility",
        href: `https://zigbee.blakadder.com/${blakadder[key]}.html`,
      });
    }
  }
  if (profile.productUrl) {
    links.push({
      name: productUrlLabel(profile.productUrl),
      description: "Manufacturer’s product page",
      href: profile.productUrl,
    });
  }
  links.push({
    name: "GitHub",
    description: "Profile source",
    href:
      "https://github.com/bramstroker/homeassistant-powercalc/tree/master/profile_library/" +
      encodeURIComponent(profile.manufacturer.dirName) +
      "/" +
      encodeURIComponent(profile.modelId),
  });

  return links;
};
