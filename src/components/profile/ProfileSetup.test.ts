import { describe, expect, it } from "vitest";

import { DeviceType } from "../../types/DeviceType";

import { buildSensorYaml, getExampleEntityId } from "./profileSetupYaml";

describe("buildSensorYaml", () => {
  it.each(["02626", "399629_2110", "on", 'Bulb "A"'])("keeps %s as a quoted string", (modelId) => {
    const yaml = buildSensorYaml({ manufacturerDir: "no", modelId, entityId: "light.test" });
    expect(yaml).toContain('manufacturer: "no"');
    expect(JSON.parse(yaml.split("model: ")[1])).toBe(modelId);
  });

  it("builds the library sensor snippet", () => {
    expect(
      buildSensorYaml({
        manufacturerDir: "signify",
        modelId: "LCT010",
        entityId: "light.my_light",
      }),
    ).toBe(
      [
        "powercalc:",
        "  sensors:",
        "    - entity_id: light.my_light",
        '      manufacturer: "signify"',
        '      model: "LCT010"',
      ].join("\n"),
    );
  });

  it("appends a sub profile to the model with a slash", () => {
    const yaml = buildSensorYaml({
      manufacturerDir: "lifx",
      modelId: "LIFX Z",
      subProfile: "length_9",
      entityId: "light.my_light",
    });

    expect(yaml).toContain('model: "LIFX Z/length_9"');
  });

  it("uses a sensor entity for the IKEA ALPSTUGA profile", () => {
    const yaml = buildSensorYaml({
      manufacturerDir: "ikea",
      modelId: "E2495",
      entityId: getExampleEntityId(DeviceType.GENERIC_IOT),
    });

    expect(yaml).toContain("entity_id: sensor.my_sensor");
  });

  it("uses the manufacturer directory name, not its display name", () => {
    const yaml = buildSensorYaml({
      manufacturerDir: "tp-link",
      modelId: "L530",
      entityId: "light.x",
    });

    expect(yaml).toContain('manufacturer: "tp-link"');
  });
});
