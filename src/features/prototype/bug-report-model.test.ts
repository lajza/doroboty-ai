import { describe, expect, it } from "vitest";
import {
  mailtoHref,
  reportBody,
  shorten,
  technicalDetails,
  type BugReport,
} from "./bug-report-model";

const base: BugReport = {
  description: "Po kliknięciu „Wyślij” nic się nie dzieje.",
  screen: "/aplikuj/ai-product-manager",
  element: { kind: "button", label: "Wyślij aplikację", heading: "Twoja aplikacja" },
  role: "kandydat",
  viewport: "390×844",
  userAgent: "TestAgent/1.0",
  version: "abc1234",
};

describe("bug report", () => {
  it("puts the description first and attaches technical details", () => {
    const body = reportBody(base);
    expect(body.startsWith("Co się stało:\nPo kliknięciu")).toBe(true);
    expect(body).toContain("Ekran: /aplikuj/ai-product-manager");
    expect(body).toContain("Zaznaczone miejsce: button „Wyślij aplikację”");
    expect(body).toContain("Sekcja: Twoja aplikacja");
    expect(body).toContain("Wersja: abc1234");
  });

  it("states when no place was marked and includes crash messages", () => {
    const details = technicalDetails({ ...base, element: null, error: "x is undefined" });
    expect(details).toContain("Zaznaczone miejsce: nie zaznaczono");
    expect(details).toContain("Błąd aplikacji: x is undefined");
  });

  it("builds an encoded mailto link for the given recipient", () => {
    const href = mailtoHref(base, "zgloszenia@example.test");
    expect(href.startsWith("mailto:zgloszenia%40example.test?subject=")).toBe(true);
    const body = decodeURIComponent(href.split("&body=")[1]);
    expect(body).toBe(reportBody(base));
  });

  it("caps long descriptions and shortens labels", () => {
    expect(reportBody({ ...base, description: "a".repeat(5000) }).length).toBeLessThan(2000);
    expect(shorten("  dużo   spacji\n i tekstu  ")).toBe("dużo spacji i tekstu");
    expect(shorten("x".repeat(200))).toHaveLength(80);
  });
});
