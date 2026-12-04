import type React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// The server function needs a real server; the upload area never calls it on first render.
vi.mock("@tanstack/react-start", () => ({ useServerFn: () => vi.fn() }));
vi.mock("@/lib/analyze-plant.functions", () => ({ analyzePlantImage: vi.fn() }));

import { Route } from "@/routes/index";

afterEach(cleanup);

describe("Upload area", () => {
  function renderPage() {
    const Page = Route.options.component as React.ComponentType;
    return render(<Page />);
  }

  it("offers separate real buttons to choose a photo and to take one", () => {
    renderPage();
    expect(screen.getByRole("button", { name: /choose a photo/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /take a photo/i })).toBeTruthy();
  });

  it("does not nest an interactive control inside another one", () => {
    renderPage();
    const zone = screen.getByTestId("drop-zone");
    // The drop zone is only a drag target: it is not itself a button or focusable.
    expect(zone.getAttribute("role")).toBeNull();
    expect(zone.getAttribute("tabindex")).toBeNull();
    for (const button of zone.querySelectorAll("button")) {
      expect(button.closest("[role='button']")).toBeNull();
      expect(button.parentElement?.closest("button")).toBeNull();
    }
  });
});
