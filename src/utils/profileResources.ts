import type { PowerProfile } from "../types/PowerProfile";

import { productUrlLabel } from "./profilePresentation";

type ZwaveResource = {
  configs: { jumpTo: string; firmware?: string }[];
  alliance?: string;
};

type Device = Pick<PowerProfile, "manufacturer" | "modelId" | "deviceSpecs" | "productUrl">;

export type ResourceLink = { name: string; description: string; href: string };

// Prerender only the matching URLs. The catalogue chunk is needed in the browser
// only for a live profile added after the last static build.
export const profileResources = async (profile: Device): Promise<ResourceLink[]> => {
  const links = [];
  const key = `${profile.manufacturer.dirName}/${profile.modelId}`;
  if (profile.deviceSpecs?.connectivity?.includes("zigbee")) {
    const { default: resources } = await import("../config/profileResources.json");
    const zigbee2mqtt: Record<string, string> = resources.zigbee2mqtt;
    const blakadder: Record<string, string> = resources.blakadder;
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
  if (profile.deviceSpecs?.connectivity?.includes("matter")) {
    const { default: resources } = await import("../config/matterResources.json");
    const devices: Record<string, { csa: string; matterAlpha: string }> = resources;
    const device = devices[key];
    if (device) {
      links.push(
        {
          name: "Matter (CSA)",
          description: "Official Matter certification",
          href: `https://csa-iot.org/csa_product/${device.csa}/`,
        },
        {
          name: "Matter Alpha",
          description: "Device specifications and compatibility",
          href: `https://www.matteralpha.com/${device.matterAlpha}`,
        },
      );
    }
  }
  if (profile.deviceSpecs?.connectivity?.includes("zwave")) {
    const { default: resources } = await import("../config/zwaveResources.json");
    const devices: Record<string, ZwaveResource> = resources;
    const device = devices[key];
    for (const { jumpTo, firmware } of device?.configs ?? []) {
      links.push({
        name: firmware ? `Z-Wave JS (firmware ${firmware})` : "Z-Wave JS",
        description: "Device configuration and parameters",
        href: `https://devices.zwave-js.io/?jumpTo=${jumpTo}`,
      });
    }
    if (device?.alliance) {
      links.push({
        name: "Z-Wave Alliance",
        description: "Certified product details",
        href: `https://products.z-wavealliance.org/z-wave-product/${device.alliance}/`,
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
