const weekdayOffsets = {
  monday: 0,
  tuesday: 1,
  wednesday: 2,
  thursday: 3,
  friday: 4,
  saturday: 5,
  sunday: 6,
};

function parseLocalDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!match) throw new Error("Vælg en gyldig konkurrencedato.");

  const [, year, month, day] = match.map(Number);
  const date = new Date(year, month - 1, day, 12);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    throw new Error("Vælg en gyldig konkurrencedato.");
  }
  return date;
}

function shiftDate(date, days) {
  const shifted = new Date(date);
  shifted.setDate(shifted.getDate() + days);
  return shifted;
}

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getMonday(date) {
  const monday = new Date(date);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
}

function escapeCalendarText(value) {
  return String(value)
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function foldCalendarLine(line) {
  const encoder = new TextEncoder();
  const folded = [];
  let current = "";
  let byteLength = 0;

  for (const character of line) {
    const characterLength = encoder.encode(character).length;
    if (byteLength + characterLength > 75) {
      folded.push(current);
      current = ` ${character}`;
      byteLength = 1 + characterLength;
    } else {
      current += character;
      byteLength += characterLength;
    }
  }
  folded.push(current);
  return folded.join("\r\n");
}

function formatCalendarTimestamp(date) {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    throw new Error("Kalenderfilens tidsstempel er ugyldigt.");
  }
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function makeEventUid(planId, week, day) {
  return `${encodeURIComponent(planId)}-w${week}-${day}@hlm-runhub`;
}

function makeFileName(goal, plan) {
  const base = `${goal.description || "traeningsprogram"}-${plan.name}`
    .toLocaleLowerCase("da")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${base || "runhub-traeningsprogram"}.ics`;
}

export function buildTrainingCalendarEvents(goal, plan) {
  if (!goal?.date) throw new Error("Vælg en konkurrencedato først.");
  if (!plan?.id || !Array.isArray(plan.weeklyKilometers)) {
    throw new Error("Vælg et gyldigt træningsprogram.");
  }
  if (
    !Array.isArray(plan.workoutsByWeek) ||
    plan.workoutsByWeek.length !== plan.weeklyKilometers.length
  ) {
    throw new Error("Det valgte program indeholder ikke et dagsprogram.");
  }

  const raceDate = parseLocalDate(goal.date);
  const raceMonday = getMonday(raceDate);
  const firstMonday = shiftDate(
    raceMonday,
    -7 * (plan.weeklyKilometers.length - 1),
  );
  const events = [];

  plan.workoutsByWeek.forEach((week, weekIndex) => {
    week.forEach((workout) => {
      const weekday = weekdayOffsets[workout.day];
      if (weekday === undefined) {
        throw new Error("Programmet indeholder en ugyldig ugedag.");
      }

      const startDate = shiftDate(firstMonday, weekIndex * 7 + weekday);
      if (startDate > raceDate) return;

      const target =
        workout.distanceKm === undefined
          ? `${workout.durationMinutes} min`
          : `${new Intl.NumberFormat("da-DK", {
              maximumFractionDigits: 1,
            }).format(workout.distanceKm)} km`;
      const description = [
        `Program: ${plan.name}`,
        `Uge ${weekIndex + 1} af ${plan.weeklyKilometers.length}`,
        `Træning: ${workout.description}`,
        `Mål: ${target}`,
        goal.description ? `Konkurrencemål: ${goal.description}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      events.push({
        week: weekIndex + 1,
        day: workout.day,
        summary: workout.description,
        description,
        start: { date: dateKey(startDate) },
        end: { date: dateKey(shiftDate(startDate, 1)) },
      });
    });
  });

  return events;
}

export function buildTrainingCalendarFile(
  goal,
  plan,
  generatedAt = new Date(),
) {
  const events = buildTrainingCalendarEvents(goal, plan);
  const timestamp = formatCalendarTimestamp(generatedAt);
  const calendarName = goal.description
    ? `${goal.description} - ${plan.name}`
    : plan.name;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Harlev Lob og Motion//RunHub//DA",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeCalendarText(calendarName)}`,
  ];

  for (const event of events) {
    const uid = makeEventUid(plan.id, event.week, event.day);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${timestamp}`,
      `DTSTART;VALUE=DATE:${event.start.date.replace(/-/g, "")}`,
      `DTEND;VALUE=DATE:${event.end.date.replace(/-/g, "")}`,
      `SUMMARY:${escapeCalendarText(event.summary)}`,
      `DESCRIPTION:${escapeCalendarText(event.description)}`,
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return {
    fileName: makeFileName(goal, plan),
    contents: `${lines.map(foldCalendarLine).join("\r\n")}\r\n`,
    eventCount: events.length,
  };
}
