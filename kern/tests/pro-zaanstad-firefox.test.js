const test = require("node:test");
const assert = require("node:assert/strict");
const bron = require("../../gemeenten/zaanstad/bronnen/zaanstad-progressiefnederland-nieuws.json");

test("PRO Zaanstad is opnieuw bewezen met de opgeslagen Firefox-route", () => {
  assert.equal(bron.id, "zaanstad-progressiefnederland-nieuws");
  assert.equal(bron.scraper.type, "gemini-recept");
  assert.equal(bron.scraper.ophaalroute, "firefox");
  assert.deepEqual(bron.scraper.ophaalrouteDomeinen, ["progressiefnederland.nl"]);
  assert.ok(bron.scraper.selectors.itemSelector);
  assert.ok(bron.scraper.selectors.titelSelector);
  assert.ok(bron.scraper.selectors.datumSelector);
});
