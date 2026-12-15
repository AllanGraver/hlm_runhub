const weekdayOffsets = {
  monday: 0,
  tuesday: 1,
  wednesday: 2,
  thursday: 3,
  friday: 4,
  saturday: 5,
  sunday: 6,
};

export function getCoachAdviceContext({ goal, plan }) {
  if (!goal?.raceDate || !plan) return null;

  const raceDate = new Date(`${goal.raceDate}T12:00:00`);
  if (!Number.isFinite(raceDate.getTime())) return null;

  const raceMonday = new Date(raceDate);
  raceMonday.setHours(12, 0, 0, 0);
  raceMonday.setDate(raceMonday.getDate() - ((raceMonday.getDay() + 6) % 7));
  const planStart = new Date(raceMonday);
  planStart.setDate(planStart.getDate() - 7 * (plan.weeklyKilometers.length - 1));

  const currentMonday = new Date();
  currentMonday.setHours(12, 0, 0, 0);
  currentMonday.setDate(currentMonday.getDate() - ((currentMonday.getDay() + 6) % 7));
  const planWeekIndex = Math.round((currentMonday - planStart) / (7 * 24 * 60 * 60 * 1000));

  return {
    goal,
    plan,
    planStart,
    planWeekIndex,
  };
}

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function shiftDate(date, days) {
  const result = new Date(date);
  result.setHours(12, 0, 0, 0);
  result.setDate(result.getDate() + days);
  return result;
}

export function getRunsOutsidePlan(activities, context) {
  if (!context?.plan?.workoutsByWeek) return activities;

  const plannedDateCounts = new Map();
  context.plan.workoutsByWeek.forEach((workouts, weekIndex) => {
    workouts.forEach((workout) => {
      const offset = weekdayOffsets[workout.day];
      if (offset === undefined) return;
      const date = shiftDate(context.planStart, weekIndex * 7 + offset);
      if (date <= new Date(`${context.goal.raceDate}T12:00:00`)) {
        const key = dateKey(date);
        plannedDateCounts.set(key, (plannedDateCounts.get(key) ?? 0) + 1);
      }
    });
  });

  const activityCounts = new Map();
  return activities.filter((activity) => {
    if (!(activity.date instanceof Date)) return true;
    const key = dateKey(activity.date);
    const index = activityCounts.get(key) ?? 0;
    activityCounts.set(key, index + 1);
    return index + 1 > (plannedDateCounts.get(key) ?? 0);
  });
}

export function buildLocalCoachAdvice({ activities, weeks, context }) {
  const now = new Date();
  const sevenDayCutoff = new Date(now);
  sevenDayCutoff.setDate(sevenDayCutoff.getDate() - 7);
  const fourWeekCutoff = new Date(now);
  fourWeekCutoff.setDate(fourWeekCutoff.getDate() - 28);

  const recentActivities = activities.filter(
    (activity) => activity.date instanceof Date && activity.date >= fourWeekCutoff,
  );
  const latestWeekActivities = recentActivities.filter(
    (activity) => activity.date >= sevenDayCutoff,
  );
  const runDates = new Set(recentActivities.map((activity) => dateKey(activity.date)));
  const latestWeekRunDates = new Set(
    latestWeekActivities.map((activity) => dateKey(activity.date)),
  );
  const runDaysPerWeek = runDates.size / 4;
  const recentDistance = recentActivities.reduce(
    (sum, activity) => sum + (Number.isFinite(activity.distanceKm) ? activity.distanceKm : 0),
    0,
  );
  const averageDistancePerWeek = recentDistance / 4;
  const sentences = [];

  if (latestWeekRunDates.size >= 7) {
    sentences.push(`Du løber hver dag: der er ${latestWeekActivities.length} uploadede løbetur${latestWeekActivities.length === 1 ? "" : "e"} fordelt på ${latestWeekRunDates.size} løbedage i den seneste uge.`);
  } else if (runDaysPerWeek >= 6.5) {
    sentences.push(`De uploadede ture viser cirka ${runDaysPerWeek.toFixed(1)} løbedage om ugen i de seneste 28 dage. Forslagene skal derfor holde dette daglige mønster, og de roligste dage skal bruges til let restitution frem for at stoppe med at løbe.`);
  } else if (runDaysPerWeek >= 4) {
    sentences.push(`Dit nuværende mønster er omkring ${runDaysPerWeek.toFixed(1)} løbeture om ugen og ${averageDistancePerWeek.toFixed(1)} km i gennemsnit. Hold trinvise fremskridt og bevar denne stabilitet i næste uge.`);
  } else {
    sentences.push(`Dit nuværende mønster er omkring ${runDaysPerWeek.toFixed(1)} løbeture om ugen. Det er derfor ikke sikkert at øge både hyppighed og volumen på én gang.`);
  }

  if (context?.goal && context.plan) {
    sentences.push(`Dit målrace er ${context.goal.description || `${context.goal.distanceKm} km`} den ${new Date(`${context.goal.raceDate}T12:00:00`).toLocaleDateString("da-DK")}. Planen er \"${context.plan.name}\" på ${context.goal.level}-niveau.`);
  }

  if (context?.plan && context.planWeekIndex >= 0 && context.planWeekIndex < context.plan.weeklyKilometers.length) {
    const target = context.plan.weeklyKilometers[context.planWeekIndex];
    const workoutCount = context.plan.workoutsByWeek?.[context.planWeekIndex]?.length;
    const targetText = Number.isFinite(target) ? `${target.toFixed(1)} km` : "programmets ugentlige mål";
    sentences.push(`I denne uge peger dit løbeprogram på ${targetText}${workoutCount ? ` fordelt på ${workoutCount} planlagte træninger` : ""}. Prioritér programets kvalitative pas og tilpas den samlede ugegradvist.`);
  }

  const outsideRuns = getRunsOutsidePlan(activities, context);
  const outsideRecentRuns = outsideRuns.filter((activity) => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 28);
    return activity.date >= cutoff;
  });
  if (outsideRecentRuns.length > 0) {
    sentences.push(`${outsideRecentRuns.length} løbetur${outsideRecentRuns.length === 1 ? "" : "e"} fra de seneste fire uger ligger uden for løbeprogrammet. Behandl alle sådanne ture som rolige restitutionsture i et afslappet tempo.`);
  }

  return `NÆSTE SKRIDT UD FRA DIT FAKTISKE MØNSTER\n\n${sentences.join("\n\n")}`;
}
