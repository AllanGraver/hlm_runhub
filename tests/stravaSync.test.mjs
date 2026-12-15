import assert from "node:assert/strict";
import {
  buildStravaActivityUrl,
  mergeStravaActivities,
} from "../src/services/stravaSync.js";

const fullUrl = buildStravaActivityUrl({ page: 3, perPage: 200, after: null });
assert.equal(fullUrl, "/api/runhub/activities?page=3&perPage=200");

const incrementalUrl = buildStravaActivityUrl({
  page: 1,
  perPage: 200,
  after: 1700000000,
});
assert.equal(incrementalUrl, "/api/runhub/activities?page=1&perPage=200&after=1700000000");

const old = { id: "old", startDateLocal: "2023-01-01T12:00:00" };
const stale = { id: "stale", startDateLocal: "2023-01-02T12:00:00" };
const imported = { id: "new", startDateLocal: "2026-12-15T12:00:00" };

assert.deepEqual(
  mergeStravaActivities([old, stale], [imported, old], true),
  [imported, old],
);
assert.deepEqual(
  mergeStravaActivities([old], [imported], false).map((activity) => activity.id),
  ["new", "old"],
);

console.log("Strava sync helpers OK");
