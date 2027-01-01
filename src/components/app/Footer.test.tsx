import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import { Footer } from "./Footer";

describe("Footer", () => {
  it("exposes the main site sections as crawlable links", () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );

    const navigation = screen.getByRole("navigation", { name: "Footer navigation" });
    const links = within(navigation).getAllByRole("link", { hidden: true });
    expect(within(navigation).getByRole("button", { name: "More links" })).toHaveAttribute(
      "popovertarget",
      "footer-links",
    );

    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Compare devices", "/compare"],
      ["Research", "/research"],
      ["Contribute", "/contribute"],
      ["What's new", "/whats-new"],
      ["About", "/about"],
      ["Browse profiles", "/"],
      ["Manufacturers", "/manufacturers"],
      ["Device types", "/device-types"],
      ["Library statistics", "/statistics"],
      ["Usage analytics", "/analytics"],
      ["Contributors", "/contributors"],
      ["Quick Start", "https://docs.powercalc.nl/quick-start/"],
      ["Measurement quality", "/measurement-quality"],
      ["Developers", "/developers"],
    ]);

    expect(screen.getByRole("link", { name: "Profile data · CC BY 4.0" })).toHaveAttribute(
      "href",
      "/about#license-heading",
    );
    expect(screen.getByRole("link", { name: "Support Powercalc" })).toHaveAttribute(
      "href",
      "https://buymeacoffee.com/bramski",
    );
  });
});
