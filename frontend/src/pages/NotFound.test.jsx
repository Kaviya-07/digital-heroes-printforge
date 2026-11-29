import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import NotFound from "./NotFound";

describe("NotFound route", () => {
  it("shows a clear recovery link back to the home page", () => {
    render(<MemoryRouter initialEntries={["/missing"]}><NotFound /></MemoryRouter>);
    expect(screen.getByRole("heading", { name: /can.t find that page/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: /back to home/i }).getAttribute("href")).toBe("/");
  });
});
