import assert from "node:assert/strict";
import {
  buildTrainingCalendarEvents,
  buildTrainingCalendarFile,
} from "../src/services/trainingPlanCalendar.js";

const goal = { date: "2026-06-10", description: "Testløb, halvmaraton" };
const selectedPlan = {
  id: "two-week-plan",
  name: "To ugers plan",
  weeklyKilometers: [5, 8],
  workoutsByWeek: [
    [{ day: "monday", description: "Rolig tur", distanceKm: 5 }],
    [
      {
        day: "wednesday",
        description: "Intervaller; lidt fart\nog pause",
        durationMinutes: 30,
      },
      { day: "sunday", description: "Langtur", distanceKm: 8 },
    ],
  ],
};

const events = buildTrainingCalendarEvents(goal, selectedPlan);

assert.deepEqual(
  events.map(({ start, end }) => [start.date, end.date]),
  [
    ["2026-06-01", "2026-06-02"],
    ["2026-06-10", "2026-06-11"],
  ],
);
assert.match(events[1].description, /Mål: 30 min/);
assert.match(events[1].description, /Konkurrencemål: Testløb, halvmaraton/);
assert.throws(
  () =>
    buildTrainingCalendarEvents(
      { date: "2026-06-10" },
      { id: "missing-daily-schedule", weeklyKilometers: [5] },
    ),
  /ikke et dagsprogram/,
);

const calendarFile = buildTrainingCalendarFile(
  goal,
  selectedPlan,
  new Date("2026-06-10T09:30:45.123Z"),
);
assert.equal(calendarFile.eventCount, 2);
assert.match(calendarFile.fileName, /\.ics$/);
assert.match(calendarFile.contents, /METHOD:PUBLISH/);
assert.match(calendarFile.contents, /DTSTART;VALUE=DATE:20260601/);
assert.match(calendarFile.contents, /SUMMARY:Intervaller\\; lidt fart\\nog pause/);
assert.match(calendarFile.contents, /Testløb\\, halvmaraton/);
assert.equal((calendarFile.contents.match(/BEGIN:VEVENT/g) ?? []).length, 2);
assert(
  calendarFile.contents
    .split("\r\n")
    .every((line) => new TextEncoder().encode(line).length <= 75),
  "calendar content lines must be folded to at most 75 UTF-8 octets",
);

console.log("Training plan calendar helpers OK");
