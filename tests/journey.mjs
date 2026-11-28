import { chromium } from "playwright";

const base = process.env.JOURNEY_URL;
if (!base) {
  console.error("JOURNEY_URL is required");
  process.exit(2);
}

const executablePath = process.env.JOURNEY_BROWSER;
const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ["--disable-gpu"],
});
const page = await browser.newPage();
page.on("pageerror", (err) => {
  console.error(`pageerror ${err.message}`);
});
const notes = [];
try {
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "5×", exact: true }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.getByText("message hidden (toxic)").first().waitFor({ timeout: 30000 });
  notes.push("hidden-visible");
  if (process.env.JOURNEY_SHOT) {
    await page.screenshot({ path: process.env.JOURNEY_SHOT, fullPage: true });
    notes.push("screenshot");
  }
  await page.getByRole("button", { name: "Mod policy" }).click();
  const slider = page.getByRole("slider", { name: /Hide when toxicity/ });
  await slider.fill("1");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Mod policy" }).click();
  const stored = await page.evaluate(() => localStorage.getItem("modsquad.policy"));
  const parsed = JSON.parse(stored);
  if (Number(parsed.hide_toxic) !== 1) {
    throw new Error(`hide_toxic after reload was ${parsed.hide_toxic}`);
  }
  const shown = await page.getByRole("slider", { name: /Hide when toxicity/ }).inputValue();
  if (Number(shown) !== 1) {
    throw new Error(`slider after reload was ${shown}`);
  }
  notes.push("policy-persisted");
  console.log(JSON.stringify({ url: base, notes, policy: parsed }));
} finally {
  await browser.close();
}
