import { expect, test } from "@playwright/test";

test("Impressum und Datenschutzerklärung sind in der mobilen Fußzeile erreichbar", async ({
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
});
