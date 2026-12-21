// gereedschap/controleer-sp-sitemap-live.js
// Tijdelijke live-smoketest voor ANHP-playground; niet bedoeld voor productie.

"use strict";

const cheerio = require("cheerio");
const record = require("../../gemeenten/zaanstad/bronnen/zaanstreek-sp-nieuws.json");
const { haalOp, haalTekstUitHtml } = require("../basis/hulpmiddelen");
const {
  scrapeNieuwsSitemap,
  parseerSitemapIndex,
  parseerNieuwsSitemap,
} = require("../scrapers/nieuws-sitemap");

const HEADERS = {
  "User-Agent": "ANHP/1.0",
  Accept: "application/xml,text/xml,application/rss+xml,text/html;q=0.9,*/*;q=0.8",
  "Accept-Language": "nl-NL,nl;q=0.9,en;q=0.8",
};

function titelUitPagina($) {
  return $("main h1, main h2, article h1, article h2, h1, h2").first().text().trim()
    || $('meta[property="og:title"]').attr("content")
    || "";
}

async function main() {
  const bron = { id: record.id, ...record.scraper };
  const host = new URL(bron.url).hostname;

  console.log("[SP live] Testbron: " + bron.naam + " (" + bron.url + ")");
  const indexXml = await haalOp(bron.url, 2, { stil: false, timeoutMs: 20_000, headers: HEADERS });
  const sitemaps = parseerSitemapIndex(indexXml, host)
    .sort((a, b) => (Date.parse(b.lastmod || "") || 0) - (Date.parse(a.lastmod || "") || 0));

  if (!sitemaps.length) throw new Error("De sitemap-index bevat geen nieuwssitemaps op hetzelfde domein.");
  console.log("[SP live] Sitemap-index bereikbaar: " + sitemaps.length + " nieuwssitemap(s).");

  // Lees in deze rooktest één artikel uit de nieuwste sitemap, ook als het artikel
  // buiten het normale venster valt. De dagelijkse scraper filtert oude artikelen weg.
  let voorbeeld = null;
  for (const sitemap of sitemaps) {
    const xml = await haalOp(sitemap.url, 2, { stil: false, timeoutMs: 20_000, headers: HEADERS });
    const artikelen = parseerNieuwsSitemap(xml, host);
    if (artikelen.length) {
      voorbeeld = artikelen.sort((a, b) => (Date.parse(b.gepubliceerdOp || "") || 0) - (Date.parse(a.gepubliceerdOp || "") || 0))[0];
      break;
    }
  }
  if (!voorbeeld) throw new Error("Geen artikel-URL gevonden in de nieuwssitemaps.");

  const html = await haalOp(voorbeeld.url, 2, {
    stil: false,
    timeoutMs: 20_000,
    headers: { ...HEADERS, Accept: "text/html,*/*;q=0.8" },
  });
  const $ = cheerio.load(html);
  const titel = titelUitPagina($);
  const inhoud = haalTekstUitHtml(html, { baseUrl: voorbeeld.url, titel });
  const lengte = inhoud && inhoud.tekst ? inhoud.tekst.trim().length : 0;
  if (!titel || lengte < 100) {
    throw new Error("Artikelpagina bereikbaar maar extractie onvoldoende: titel=" + Boolean(titel) + ", tekst=" + lengte + " tekens, url=" + voorbeeld.url);
  }
  console.log('[SP live] Artikelpagina bereikbaar: "' + titel + '" (' + lengte + " tekens tekst).");

  const berichten = await scrapeNieuwsSitemap(bron);
  console.log("[SP live] Normale ANHP-scrape afgerond: " + berichten.length + " actueel artikel(en) verwerkt.");
  if (berichten.length) console.log("[SP live] Voorbeeld uit normale scrape: " + berichten[0].titel);
}

main().catch((fout) => {
  console.error("[SP live] MISLUKT: " + (fout.stack || fout.message));
  process.exitCode = 1;
});
