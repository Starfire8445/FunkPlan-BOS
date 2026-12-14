import { expect, test } from "@playwright/test";

test("Impressum und Datenschutzerklärung sind mobil in der Fußzeile und in den Einstellungen erreichbar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const footer = page.getByRole("navigation", {
    name: "Rechtliche Informationen",
  });
  const imprintButton = footer.getByRole("button", { name: "Impressum" });
  await imprintButton.click();
  const imprint = page.getByRole("dialog", { name: "Impressum" });
  await expect(
    imprint.getByRole("heading", { name: "Anbieterin von FEplan" }),
  ).toBeVisible();
  const provider = imprint.locator("address");
  await expect(provider).toContainText("Jana Reuter");
  await expect(provider).toContainText("47058 Duisburg");
  const address = await provider.innerText();
  const email = "mailto:appstore.jana@gmail.com";
  await expect(provider.getByRole("link")).toHaveAttribute("href", email);
  await expect(
    imprint.getByRole("link", {
      name: "IdF NRW · Ausbildungsmaterial Digitalfunk",
    }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(imprintButton).toBeFocused();
  await footer.getByRole("button", { name: "Datenschutz" }).click();
  const privacy = page.getByRole("dialog", { name: "Datenschutzerklärung" });
  await expect(privacy.locator("address")).toHaveText(address, {
    useInnerText: true,
  });
  await expect(privacy.locator("address").getByRole("link")).toHaveAttribute(
    "href",
    email,
  );
  await expect(privacy).toContainText("IndexedDB");
  await expect(privacy).toContainText("IP-Adresse");
  await expect(
    privacy.getByRole("button", { name: "Lokale Daten löschen" }),
  ).toBeEnabled();

  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Einstellungen öffnen" }).click();
  const settings = page.getByRole("dialog", { name: "Einstellungen" });
  const sections = settings.getByRole("navigation", {
    name: "Einstellungsbereiche",
  });
  const imprintSection = sections.getByRole("button", {
    name: "Impressum",
    exact: true,
  });
  const privacySection = sections.getByRole("button", {
    name: "Datenschutzerklärung",
    exact: true,
  });
  await expect(imprintSection).toBeInViewport();
  await expect(privacySection).toBeInViewport();
  await imprintSection.click();
  await expect(imprintSection).toHaveAttribute("aria-pressed", "true");
  await expect(settings.locator("address")).toHaveText(address, {
    useInnerText: true,
  });
  await privacySection.click();
  await expect(privacySection).toHaveAttribute("aria-pressed", "true");
  await expect(settings).toContainText("IndexedDB");
  await expect(
    settings.getByRole("button", { name: "Lokale Daten löschen" }),
  ).toBeEnabled();
});
