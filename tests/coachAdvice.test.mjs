import assert from "node:assert/strict";
import {
  buildLocalCoachAdvice,
  getCoachAdviceContext,
  getRunsOutsidePlan,
} from "../src/services/coachAdvice.js";

const goal = {
  description: "Halvmaraton",
  distanceKm: 21.1,
  raceDate: "2026-12-27",
  level: "build",
};
const plan = {
  name: "Halvmaraton Build",
  distanceKm: 21.1,
  level: "build",
  weeklyKilometers: [30, 35, 40],
  workoutsByWeek: [[
    { day: "monday", description: "Rolig tur", distanceKm: 8 },
    { day: "sunday", description: "Lang tur", distanceKm: 22 },
  ], [
    { day: "monday", description: "Rolig tur", distanceKm: 8 },
  ], []],
};
const context = getCoachAdviceContext({ goal, plan });
const activities = [{
  date: new Date("2026-12-15T12:00:00"),
  distanceKm: 8,
  movingTimeSeconds: 2700,
}];
const sameDayActivities = [
  { date: new Date("2026-12-14T12:00:00"), distanceKm: 8, movingTimeSeconds: 2700 },
  { date: new Date("2026-12-14T18:00:00"), distanceKm: 5, movingTimeSeconds: 1800 },
];

assert.equal(context.planWeekIndex >= 0, true);
assert.equal(getRunsOutsidePlan(activities, context).length, 1);
assert.equal(getRunsOutsidePlan(sameDayActivities, context).length, 1);

const advice = buildLocalCoachAdvice({
  activities: Array.from({ length: 28 }, (_, index) => {
    const date = new Date("2026-12-15T12:00:00");
    date.setDate(date.getDate() - index);
    return { date, distanceKm: 10, movingTimeSeconds: 3000 };
  }),
  weeks: Array.from({ length: 4 }, () => ({
    runCount: 7,
    distanceKm: 50,
  })),
  context,
});
assert.match(advice, /løber hver dag/);
assert.match(advice, /Dit målrace er Halvmaraton/);
assert.match(advice, /Planen er "Halvmaraton Build"/);
console.log("Coach advice OK");
