import assert from "node:assert/strict";
import { buildTrainingCalendarEvents } from "../src/services/trainingPlanCalendar.js";

const events = buildTrainingCalendarEvents(
  { date: "2026-06-10", description: "Testløb" },
  {
    id: "two-week-plan",
    name: "To ugers plan",
    weeklyKilometers: [5, 8],
    workoutsByWeek: [
      [{ day: "monday", description: "Rolig tur", distanceKm: 5 }],
      [
        { day: "wednesday", description: "Intervaller", durationMinutes: 30 },
        { day: "sunday", description: "Langtur", distanceKm: 8 },
      ],
    ],
  },
);

assert.deepEqual(
  events.map(({ start, end }) => [start.date, end.date]),
  [
    ["2026-06-01", "2026-06-02"],
    ["2026-06-10", "2026-06-11"],
  ],
);
assert.match(events[1].description, /Mål: 30 min/);
assert.match(events[1].description, /Konkurrencemål: Testløb/);
assert.throws(
  () =>
    buildTrainingCalendarEvents(
      { date: "2026-06-10" },
      { id: "missing-daily-schedule", weeklyKilometers: [5] },
    ),
  /ikke et dagsprogram/,
);

console.log("Training plan calendar helpers OK");
