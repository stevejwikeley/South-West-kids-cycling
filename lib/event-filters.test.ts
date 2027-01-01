import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDisciplines, parseRegions, regionsToMatch } from "./event-filters.ts";

const params = (s: string) => new URLSearchParams(s);

test("reads comma-separated disciplines and regions", () => {
  assert.deepEqual(parseDisciplines(params("discipline=cx,coaching")), ["cx", "coaching"]);
  assert.deepEqual(parseRegions(params("region=devon,bristol")), ["devon", "bristol"]);
});

test("drops unknown, blank and padded-out values but keeps the valid ones", () => {
  assert.deepEqual(parseDisciplines(params("discipline=cx,%20,nonsense,%20xc")), ["cx", "xc"]);
  assert.deepEqual(parseRegions(params("region=narnia,,devon")), ["devon"]);
});

test("missing or wholly invalid params mean no filter", () => {
  assert.deepEqual(parseDisciplines(params("")), []);
  assert.deepEqual(parseDisciplines(params("discipline=nonsense")), []);
  assert.deepEqual(parseRegions(params("region=narnia")), []);
});

test("devon and cornwall also match events stored as both", () => {
  assert.deepEqual(regionsToMatch(["devon"]), ["devon", "both"]);
  assert.deepEqual(regionsToMatch(["cornwall"]), ["cornwall", "both"]);
  assert.deepEqual(regionsToMatch(["somerset"]), ["somerset"]);
});
