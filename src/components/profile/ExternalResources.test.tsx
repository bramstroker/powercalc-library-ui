import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { DeviceSpecs } from "../../types/PowerProfile";
import { profileResources } from "../../utils/profileResources";

import { ExternalResources } from "./ExternalResources";

const ikea = { dirName: "ikea", fullName: "IKEA", aliases: [] };
const deviceSpecs: DeviceSpecs = { connectivity: ["zigbee"] };
const plug = { manufacturer: ikea, modelId: "E1603", deviceSpecs };

describe("ExternalResources", () => {
  it("includes the matching catalogue pages in the initial HTML", async () => {
    const html = renderToStaticMarkup(<ExternalResources links={await profileResources(plug)} />);
    expect(html).toContain("External resources");
    expect(html).toContain('href="https://www.zigbee2mqtt.io/devices/E160x_E170x_E190x.html"');
    expect(html).toContain('href="https://zigbee.blakadder.com/Ikea_E1603.html"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("links INSPELNING to the shared Zigbee2MQTT page and omits unavailable resources", async () => {
    const html = renderToStaticMarkup(
      <ExternalResources links={await profileResources({ ...plug, modelId: "E2206" })} />,
    );
    expect(html).toContain('href="https://www.zigbee2mqtt.io/devices/E22xx.html"');
    expect(html).not.toContain("Blakadder");
  });

  it("links to the specific Matter certificate and Matter Alpha device", async () => {
    const links = await profileResources({
      manufacturer: ikea,
      modelId: "LED2404G6",
      deviceSpecs: { connectivity: ["matter", "thread"] },
    });
    const html = renderToStaticMarkup(<ExternalResources links={links} />);
    expect(html).toContain('href="https://csa-iot.org/csa_product/kajplats-e14-ws-globe-806lm/"');
    expect(html).toContain(
      'href="https://www.matteralpha.com/ikea-of-sweden/kajplats-e14-smart-white-spectrum-led-globe-806-lm-p3568"',
    );
  });

  it("requires a reviewed Matter device and current Matter support", async () => {
    const bulb = { manufacturer: ikea, modelId: "LED2404G6" };
    expect((await profileResources({ ...bulb, deviceSpecs })).map((link) => link.name)).toEqual([
      "GitHub",
    ]);
    const unknown = await profileResources({
      ...bulb,
      modelId: "unknown",
      deviceSpecs: { connectivity: ["matter"] },
    });
    expect(unknown.map((link) => link.name)).toEqual(["GitHub"]);
  });

  it("shows manufacturer information independently of Zigbee support", async () => {
    const html = renderToStaticMarkup(
      <ExternalResources
        links={await profileResources({
          ...plug,
          deviceSpecs: { connectivity: ["wifi"] },
          productUrl: "https://www.example.org/store/a",
        })}
      />,
    );
    expect(html).toContain('href="https://www.example.org/store/a"');
    expect(html).toContain(">example.org<");
    expect(html).not.toContain("Zigbee");
  });

  it("links only the source when the manufacturer does not match", async () => {
    const profile = { ...plug, manufacturer: { ...ikea, dirName: "other" } };
    const html = renderToStaticMarkup(
      <ExternalResources links={await profileResources(profile)} />,
    );
    expect(html).toContain("profile_library/other/E1603");
    expect(html).not.toContain("Blakadder");
    expect(html).not.toContain("Zigbee2MQTT");
  });
});
