import { describe, expect, it } from "vitest";

import { DeviceType } from "../types/DeviceType";
import type { PowerProfile } from "../types/PowerProfile";

import { currencyForLocale, defaultElectricityPrice } from "./currency";
import { annualKwh, comparisonGroup, parseRate, relatedDevices } from "./energy";

const plug = {
  manufacturer: { dirName: "ikea", fullName: "IKEA" },
  name: "GRILLPLATS smart plug",
  modelId: "E2491",
  deviceType: DeviceType.SMART_SWITCH,
  deviceSpecs: { formFactor: "plug" },
  standbyPower: 0.22,
  standbyPowerOn: 0.47,
  mainsVoltage: 230,
} as PowerProfile;

describe("annual energy use", () => {
  it("preserves energy precision for partial days and accepts decimal commas", () => {
    expect(annualKwh(0.9)).toBeCloseTo(7.884);
    expect(annualKwh(0.47, 12) + annualKwh(0.22, 12)).toBeCloseTo(3.0222, 4);
    expect(annualKwh(0)).toBe(0);
    expect(parseRate("0,30")).toBe(0.3);
    expect(parseRate("0")).toBe(0);
  });
  it.each(["", "-1", "1e5", "3,2.1", "NaN"])("does not display a cost for %s", (input) => {
    expect(parseRate(input)).toBeNull();
  });
});
describe("currency by region", () => {
  it.each([
    ["nl-NL", "EUR"],
    ["en-US", "USD"],
    ["en-GB", "GBP"],
    ["fr-CA", "CAD"],
    ["de-CH", "CHF"],
    ["ja-JP", "JPY"],
    ["en", "EUR"],
  ])("uses %s to suggest %s", (locale, currency) => {
    expect(currencyForLocale(locale)).toBe(currency);
  });
});

describe("default household electricity prices", () => {
  it.each([
    ["nl-NL", "EUR", "0.28"],
    ["nl-BE", "EUR", "0.36"],
    ["fr-BE", "EUR", "0.36"],
    ["el-GR", "EUR", "0.24"],
    ["en-GB", "GBP", "0.33"],
    ["pl-PL", "PLN", "1.27"],
    ["de-DE", "USD", "0.18"],
    ["en-US", "EUR", "0.28"],
    ["en", "EUR", "0.28"],
    ["en-IE", "INR", ""],
  ])("suggests the right rate for %s with %s selected", (locale, currency, rate) => {
    expect(defaultElectricityPrice(locale, currency)).toBe(rate);
  });
});

describe("device comparisons", () => {
  it("requires both readings and a known mains supply for plugs", () => {
    expect(comparisonGroup({ ...plug, standbyPower: 0 })).toBe("smart-plugs");
    expect(comparisonGroup({ ...plug, standbyPowerOn: undefined })).toBeNull();
    expect(comparisonGroup({ ...plug, mainsVoltage: null })).toBeNull();
    expect(comparisonGroup({ ...plug, mainsVoltage: 5 })).toBeNull();
    expect(comparisonGroup({ ...plug, deviceSpecs: { formFactor: "relay" } })).toBeNull();
  });
  it("includes Echo and Nest speakers but excludes routers and unrelated models", () => {
    const nest = {
      ...plug,
      manufacturer: { dirName: "google", fullName: "Google", aliases: [] },
      name: "Nest Hub",
      deviceType: DeviceType.SMART_SPEAKER,
    };
    expect(comparisonGroup(nest)).toBe("echo-vs-nest");
    expect(
      comparisonGroup({
        ...nest,
        manufacturer: { ...nest.manufacturer, dirName: "amazon" },
        name: "Echo Dot",
      }),
    ).toBe("echo-vs-nest");
    expect(comparisonGroup({ ...nest, name: "Home Mini" })).toBeNull();
    expect(comparisonGroup({ ...nest, deviceType: DeviceType.GENERIC_IOT })).toBeNull();
    expect(comparisonGroup({ ...nest, standbyPower: null })).toBeNull();
  });
  it("links to comparable devices without self links or mismatched voltages", () => {
    const devices = relatedDevices(plug, [
      { ...plug },
      { ...plug, modelId: "US", mainsVoltage: 120 },
      { ...plug, modelId: "USB", mainsVoltage: null },
      { ...plug, modelId: "E2206" },
      { ...plug, modelId: "relay", deviceSpecs: { formFactor: "relay" } },
    ]);
    expect(devices.map((device) => device.path)).toEqual(["/profiles/ikea/e2206"]);
  });
});
