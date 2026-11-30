import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function choose(page: Page, name: string) {
  await page.goto("/#/auth/sign-in");
  await page.getByRole("button", { name: `Wejdź jako ${name}`, exact: true }).click();
}

for (const width of [1280, 390]) {
  test(`bug report marks a place, keeps typed values out and restores focus at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await choose(page, "Anna Kowalska");
    await page.goto("/#/oferty");
    const trigger = page.getByRole("button", { name: "Zgłoś błąd", exact: true });
    await expect(trigger).toBeInViewport();
    await trigger.click();
    const bar = page.getByRole("dialog", { name: "Zaznaczanie miejsca błędu" });
    await expect(bar).toBeVisible();
    await expect(bar.getByRole("button", { name: "Pomiń", exact: true })).toBeFocused();
    await page.locator("main h1").first().click();
    const dialog = page.getByRole("dialog", { name: "Zgłoś błąd" });
    await expect(dialog).toBeVisible();
    const heading = (await page.locator("main h1").first().textContent())!.trim();
    await expect(dialog.locator(".bug-report-marked p")).toContainText(heading.slice(0, 20));
    const copy = dialog.getByRole("button", { name: "Kopiuj treść", exact: true });
    await expect(copy).toBeDisabled();
    await dialog.getByLabel("Co się stało?").fill("Lista ofert nie przewija się do końca.");
    await expect(copy).toBeEnabled();
    await dialog.getByText("Co jeszcze dołączymy").click();
    await expect(dialog.locator("pre")).toContainText("Ekran: /oferty");
    await expect(dialog.locator("pre")).toContainText("Rola: kandydat");
    const accessibility = await new AxeBuilder({ page }).include(".bug-report-dialog").analyze();
    expect(accessibility.violations).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
}

test("bug report never includes values typed into form fields", async ({ page }) => {
  await choose(page, "Anna Kowalska");
  await page.goto("/#/aplikuj/ai-product-manager");
  const answer = page.getByLabel("Dlaczego pasujesz do tej roli?");
  const secret = "Prywatna treść odpowiedzi kandydata 12345";
  await answer.fill(secret);
  await page.getByRole("button", { name: "Zgłoś błąd", exact: true }).click();
  await answer.click();
  const dialog = page.getByRole("dialog", { name: "Zgłoś błąd" });
  await expect(dialog.locator(".bug-report-marked p")).toContainText(
    "Dlaczego pasujesz do tej roli?",
  );
  await dialog.getByText("Co jeszcze dołączymy").click();
  await expect(dialog).not.toContainText(secret);
  // The click was captured by the picker and did not change the field.
  await page.keyboard.press("Escape");
  await expect(answer).toHaveValue(secret);
});

test("bug report keyboard path skips marking and Escape cancels pick mode", async ({ page }) => {
  await page.goto("/#/");
  const trigger = page.getByRole("button", { name: "Zgłoś błąd", exact: true });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Zaznaczanie miejsca błędu" })).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Zgłoś błąd" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Nie zaznaczono miejsca na stronie.");
  await expect(dialog).toContainText("Rola: niezalogowany");
});
