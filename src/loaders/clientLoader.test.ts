import { describe, expect, it, vi } from "vitest";

import { loadPrerenderedOrLive, revalidateCollection } from "./clientLoader";

const args = (serverLoader: () => Promise<unknown>) =>
  ({ serverLoader }) as Parameters<typeof loadPrerenderedOrLive>[0];

describe("loadPrerenderedOrLive", () => {
  it("uses generated route data when it exists", async () => {
    const liveLoader = vi.fn();
    const generated = { modelId: "existing" };

    await expect(
      loadPrerenderedOrLive(
        args(async () => generated),
        liveLoader,
      ),
    ).resolves.toBe(generated);
    expect(liveLoader).not.toHaveBeenCalled();
  });

  it("loads a newly added route from the live API after a prerender 404", async () => {
    const live = { modelId: "new-profile" };
    const liveLoader = vi.fn(async () => live);

    await expect(
      loadPrerenderedOrLive(
        args(async () => {
          throw new Response("Not Found", { status: 404 });
        }),
        liveLoader,
      ),
    ).resolves.toBe(live);
    expect(liveLoader).toHaveBeenCalledOnce();
  });

  it("does not hide non-404 failures", async () => {
    const failure = new Response("Unavailable", { status: 503 });
    const liveLoader = vi.fn();

    await expect(
      loadPrerenderedOrLive(
        args(async () => {
          throw failure;
        }),
        liveLoader,
      ),
    ).rejects.toBe(failure);
    expect(liveLoader).not.toHaveBeenCalled();
  });
});

it("only skips reloading collection data for local search and filter changes", () => {
  const revalidate = (path: string) =>
    revalidateCollection({
      currentUrl: new URL("https://library.powercalc.nl/device-types/light"),
      nextUrl: new URL(path, "https://library.powercalc.nl"),
      defaultShouldRevalidate: true,
    } as Parameters<typeof revalidateCollection>[0]);
  expect(revalidate("/device-types/light?q=Hue")).toBe(false);
  expect(revalidate("/device-types/network?q=Hue")).toBe(true);
  expect(revalidate("/device-types/light")).toBe(true);
});
