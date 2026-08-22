import { expect, test } from "@playwright/test";

test("add, select, move, and persist a symbolic figure", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel("Name").fill("River");
  await page.getByLabel("Figure type").selectOption("Place or idea");
  await page
    .getByLabel("Description")
    .fill("A changing direction held as a symbol");
  await page.getByRole("button", { name: "Place on board" }).click();

  const token = page.getByRole("button", {
    name: /River, Place or idea, moved 0 times/i,
  });
  await expect(token).toBeVisible();
  await expect(page.getByRole("heading", { name: "River" })).toBeVisible();

  await token.click();
  await expect(
    page.getByRole("button", { name: /River, Place or idea, moved 1 time/i }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Move again" }).click();
  await expect(
    page.getByRole("button", { name: /River, Place or idea, moved 2 times/i }),
  ).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("button", { name: /River, Place or idea, moved 2 times/i }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "River" })).toBeVisible();
});

test("local demo reflections remain available without an API key", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Name").fill("Calm");
  await page.getByLabel("Figure type").selectOption("Feeling");
  await page.getByRole("button", { name: "Place on board" }).click();
  await page.getByRole("button", { name: "Invite possible voice" }).click();
  await expect(page.getByText("Local demo · imaginative reflection")).toBeVisible();
  await expect(page.getByText(/As a possible voice…/)).toBeVisible();
});
