import assert from "node:assert/strict";
import test from "node:test";
import sitemap from "../app/sitemap";
import {GET} from "../app/core-sitemap.xml/route";

test("AC1: core sitemap does not invent modification dates at request time", async () => {
  const body = await GET().text();
  assert.ok(body.includes("<loc>https://rugby-now.com/advertise</loc>"));
  assert.equal(body.includes("<lastmod>"), false, "unknown static edit dates must be omitted");
});

test("AC2: static pages and player source checks are not reported as content edits", () => {
  const entries = sitemap();
  const agenda = entries.find(entry => new URL(entry.url).pathname === "/agenda")!;
  assert.equal(agenda.lastModified, undefined);
  const players = entries.filter(entry => new URL(entry.url).pathname.startsWith("/players/"));
  assert.ok(players.length > 0);
  assert.ok(players.every(entry => entry.lastModified === undefined), "player checkedAt is not a content-modification timestamp");
});

test("AC4: repeated sitemap reads retain URLs and never create new page modification times", async () => {
  const firstCore = await GET().text();
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(await GET().text(), firstCore);
  const first = sitemap(), second = sitemap();
  assert.deepEqual(first, second);
  assert.equal(new Set(first.map(entry => entry.url)).size, first.length);
});
