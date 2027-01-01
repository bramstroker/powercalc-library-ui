import { afterEach, describe, expect, it, vi } from "vitest";

import { selectVariant } from "../components/profile/profilePower";
import { API_ENDPOINTS } from "../config/api";
import { queryClient } from "../queryClient";
import type { PowerProfile } from "../types/PowerProfile";

import { loadProfilePower, prerenderPower } from "./profilePower.server";

const profile = {
  manufacturer: { dirName: "eufy" },
  modelId: "T8400",
  subProfileCount: 2,
  calculationStrategy: "fixed",
} as PowerProfile;
const source =
  "https://raw.githubusercontent.com/bramstroker/homeassistant-powercalc/master/profile_library/eufy/T8400/";
const files = ["night/model.json", "model.json", "default/model.json"].map((path) => ({
  path,
  url: source + path,
}));

afterEach(() => {
  vi.unstubAllGlobals();
  queryClient.clear();
});

describe("prerendered power data", () => {
  it("preserves per-relay power in the static route", async () => {
    const multi_switch_config = { power: 0.31 };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ multi_switch_config })));
    const snapshot = await loadProfilePower({ ...profile, subProfileCount: 0 });
    expect(snapshot?.base).toEqual({ multi_switch_config });
  });

  it("includes the second fixed camera reading in the prerendered route", async () => {
    const fetch = vi.fn(async (url: string) => {
      if (url.includes("/download/")) return Response.json(files);
      if (url === source + "model.json")
        return Response.json({ sub_profile_select: { default: "default" } });
      return Response.json({ fixed_config: { power: url.includes("/night/") ? 4 : 2 } });
    });
    vi.stubGlobal("fetch", fetch);
    const data = await loadProfilePower({ ...profile, deviceType: "camera" } as PowerProfile);
    expect(data?.alternate).toEqual({ name: "night", config: { fixed_config: { power: 4 } } });
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it.each([false, true])(
    "loads just the preferred variant, including flattened file listings (%s)",
    async (flattened) => {
      const fetch = vi
        .fn()
        .mockResolvedValueOnce(
          Response.json(flattened ? files.map((f) => ({ ...f, path: "model.json" })) : files),
        )
        .mockResolvedValueOnce(
          Response.json({
            sub_profile_select: { default: "default" },
            name: "Excluded",
            standby_power: 0,
          }),
        )
        .mockResolvedValueOnce(Response.json({ fixed_config: { power: 1.45 } }));
      vi.stubGlobal("fetch", fetch);
      const data = await loadProfilePower(profile);
      expect(fetch.mock.calls.map(([url]) => url)).toEqual([
        API_ENDPOINTS.DOWNLOAD + "/eufy/T8400",
        source + "model.json",
        source + "default/model.json",
      ]);
      expect(data?.base).toEqual({ sub_profile_select: { default: "default" }, standby_power: 0 });
      expect(data?.variants.map((item) => item.name)).toEqual(["night", "default"]);
      expect(data?.initial).toEqual({ name: "default", config: { fixed_config: { power: 1.45 } } });
    },
  );

  it("shares the render pass, isolates failures and reuses linked measurements", async () => {
    const linked = { ...profile, modelId: "other", linkedProfile: "eufy/T8400" };
    const missing = { ...profile, modelId: "missing", subProfileCount: 0 };
    const fetch = vi.fn(async (url: string) => {
      if (url.endsWith("/missing")) return new Response(null, { status: 503 });
      if (url.includes("/download/")) return Response.json(files);
      return Response.json({ fixed_config: { power: 1.45 } });
    });
    vi.stubGlobal("fetch", fetch);
    queryClient.setQueryData(["library"], { powerProfiles: [profile, linked, missing] });
    const [data, copy, failed] = await Promise.all([profile, linked, missing].map(prerenderPower));
    expect(data?.initial?.config).toEqual({ fixed_config: { power: 1.45 } });
    expect(copy).toBe(data);
    expect(failed).toBeUndefined();
    expect(fetch.mock.calls.filter(([url]) => url.endsWith("/T8400"))).toHaveLength(1);
  });

  it("renders a queued profile while all five background requests are still pending", async () => {
    const profiles = Array.from({ length: 9 }, (_, i) => ({
      ...profile,
      modelId: String(i),
      subProfileCount: 0,
    }));
    const requested = profiles[8];
    const blocked = Promise.withResolvers<void>();
    const fetch = vi.fn(async (url: string) => {
      if (!url.endsWith("/8")) await blocked.promise;
      return Response.json({ fixed_config: { power: 2 } });
    });
    vi.stubGlobal("fetch", fetch);
    queryClient.setQueryData(["library"], { powerProfiles: profiles });

    try {
      const data = await prerenderPower(requested);
      expect(data?.base.fixed_config).toEqual({ power: 2 });
      expect(await prerenderPower(requested)).toBe(data);
      expect(fetch).toHaveBeenCalledTimes(6);
    } finally {
      blocked.resolve();
    }

    await Promise.all(profiles.map(prerenderPower));
    expect(fetch).toHaveBeenCalledTimes(profiles.length);
  });

  it("uses the standard strip length for variants with only lookup tables", async () => {
    const paths = [
      "extension/hs.csv",
      "standard_length/hs.csv.gz",
      "standard_length/color_temp.csv",
    ];
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json(paths.map((path) => ({ path, url: source + path }))))
      .mockResolvedValueOnce(Response.json({ standby_power: 0.53 }));
    vi.stubGlobal("fetch", fetch);
    const data = await loadProfilePower({ ...profile, calculationStrategy: "lut" } as PowerProfile);
    expect(fetch.mock.calls[0][0]).toContain("?includePlots=1");
    expect(data?.graphFiles?.map((f) => f.path)).toEqual(paths);
    expect(data?.variants).toEqual([{ name: "extension" }, { name: "standard_length" }]);
    expect(selectVariant(data!.variants, data!.base)?.name).toBe("standard_length");
    expect(selectVariant(data!.variants, data!.base, "extension")?.name).toBe("extension");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("keeps off-site downloads out of the server request queue", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json([{ path: "night/model.json", url: "https://example.com/night/model.json" }]),
      );
    vi.stubGlobal("fetch", fetch);
    expect(await loadProfilePower(profile)).toBeUndefined();
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
