const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const bestanden = [
  ["gemeenten/zaanstad/bronnen/rosa-zaanstad.json", "rosa-zaanstad"],
  ["gemeenten/zaanstad/bronnen/democratisch-zaanstad.json", "democratisch-zaanstad"],
  ["gemeenten/zaanstad/bronnen/pvdd-zaanstad.json", "pvdd-zaanstad"],
  ["gemeenten/zaanstad/bronnen/sportbedrijf-zaanstad-nieuws.json", "sportbedrijf-zaanstad-nieuws"],
  ["gemeenten/_regio/bronnen/hhnk-ibabs.json", "hhnk-ibabs"],
  ["gemeenten/_regio/bronnen/vng-nieuws.json", "vng-nieuws"],
  ["gemeenten/_regio/bronnen/vrk-nieuws.json", "vrk-nieuws"],
];

function leesBron(relatief) {
  const bestand = path.join(root, relatief);
  assert.ok(fs.existsSync(bestand), `bronbestand ontbreekt: ${relatief}`);
  return JSON.parse(fs.readFileSync(bestand, "utf8"));
}

test("alle recent toegevoegde bronnen bestaan en hebben een complete basisconfiguratie", () => {
  const ids = new Set();
  for (const [bestand, verwachtId] of bestanden) {
    const bron = leesBron(bestand);
    assert.equal(bron.id, verwachtId, bestand);
    assert.ok(bron.scraper && typeof bron.scraper.url === "string" && bron.scraper.url.startsWith("https://"), bestand);
    assert.ok(typeof bron.scraper.naam === "string" && bron.scraper.naam.length > 0, bestand);
    assert.ok(["nieuws", "agenda", "signalering"].includes(bron.lijst), bestand);
    assert.ok(bron.profiel && typeof bron.profiel.rubriek === "string", bestand);
    assert.ok(bron.dekking, bestand);
    assert.ok(!ids.has(bron.id), `dubbel bron-id: ${bron.id}`);
    ids.add(bron.id);
  }
  assert.equal(ids.size, 7);
});

test("speciale routes en bronsoorten zijn begrensd en expliciet vastgelegd", () => {
  const pvdd = leesBron(bestanden[2][0]);
  assert.equal(pvdd.scraper.ophaalroute, "firefox");
  assert.deepEqual(pvdd.scraper.ophaalrouteDomeinen, ["partijvoordedieren.nl"]);

  const hhnk = leesBron(bestanden[4][0]);
  assert.equal(hhnk.lijst, "signalering");
  assert.equal(hhnk.scraper.alleenAgenda, true);

  const vng = leesBron(bestanden[5][0]);
  assert.equal(vng.scraper.type, "rss");

  const vrk = leesBron(bestanden[6][0]);
  assert.equal(vrk.scraper.type, "generieke-lijst");
  assert.deepEqual(vrk.dekking, ["beverwijk", "bloemendaal", "haarlem", "heemskerk", "heemstede", "velsen", "zandvoort"]);
});
