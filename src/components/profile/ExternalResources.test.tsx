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

  it("distinguishes Z-Wave JS firmware ranges and links the certified product", async () => {
    const links = await profileResources({
      manufacturer: { dirName: "fibaro", fullName: "Fibaro", aliases: [] },
      modelId: "FGWP-102",
      deviceSpecs: { connectivity: ["zwave"] },
    });
    const html = renderToStaticMarkup(<ExternalResources links={links} />);
    expect(html).toContain("Z-Wave JS (firmware ≤ 3.1)");
    expect(html).toContain("Z-Wave JS (firmware ≥ 3.2)");
    expect(html).toContain('href="https://devices.zwave-js.io/?jumpTo=0x010f:0x0602:0x1001:0.0"');
    expect(html).toContain('href="https://devices.zwave-js.io/?jumpTo=0x010f:0x0602:0x1001:3.2"');
    expect(html).toContain(
      'href="https://products.z-wavealliance.org/z-wave-product/fibaro-wall-plug-e-f/"',
    );
  });

  it("only shows reviewed links for active Z-Wave profiles", async () => {
    const bulb = {
      manufacturer: { dirName: "zipato", fullName: "Zipato", aliases: [] },
      modelId: "RGBWE2",
    };
    const links = await profileResources({ ...bulb, deviceSpecs: { connectivity: ["zwave"] } });
    expect(links.map((link) => link.name)).toEqual(["Z-Wave JS", "GitHub"]);
    expect(links[0].href).toBe("https://devices.zwave-js.io/?jumpTo=0x0131:0x0002:0x0003:0.0");
    expect((await profileResources({ ...bulb, deviceSpecs })).map((link) => link.name)).toEqual([
      "GitHub",
    ]);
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
