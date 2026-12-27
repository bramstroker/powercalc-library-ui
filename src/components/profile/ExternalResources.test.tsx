import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { DeviceSpecs } from "../../types/PowerProfile";

import { ExternalResources } from "./ExternalResources";

const ikea = { dirName: "ikea", fullName: "IKEA", aliases: [] };
const deviceSpecs: DeviceSpecs = { connectivity: ["zigbee"] };
const plug = { manufacturer: ikea, modelId: "E1603", deviceSpecs };

describe("ExternalResources", () => {
  it("includes the matching catalogue pages in the initial HTML", () => {
    const html = renderToStaticMarkup(<ExternalResources profile={plug} />);
    expect(html).toContain("External resources");
    expect(html).toContain('href="https://www.zigbee2mqtt.io/devices/E160x_E170x_E190x.html"');
    expect(html).toContain('href="https://zigbee.blakadder.com/Ikea_E1603.html"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("links INSPELNING to the shared Zigbee2MQTT page and omits unavailable resources", () => {
    const html = renderToStaticMarkup(
      <ExternalResources profile={{ ...plug, modelId: "E2206" }} />,
    );
    expect(html).toContain('href="https://www.zigbee2mqtt.io/devices/E22xx.html"');
    expect(html).not.toContain("Blakadder");
  });

  it("shows manufacturer information independently of Zigbee support", () => {
    const html = renderToStaticMarkup(
      <ExternalResources
        profile={{
          ...plug,
          deviceSpecs: { connectivity: ["wifi"] },
          productUrl: "https://www.example.org/store/a",
        }}
      />,
    );
    expect(html).toContain('href="https://www.example.org/store/a"');
    expect(html).toContain(">example.org<");
    expect(html).not.toContain("Zigbee");
  });

  it("omits the section when only the model ID matches", () => {
    const profile = { ...plug, manufacturer: { ...ikea, dirName: "other" } };
    expect(renderToStaticMarkup(<ExternalResources profile={profile} />)).toBe("");
  });
});
