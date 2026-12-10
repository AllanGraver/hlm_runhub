export function descriptionIncludesWorkoutTarget(workout) {
  const isDistance = workout.distanceKm !== undefined;
  const target = isDistance ? workout.distanceKm : workout.durationMinutes;
  const amounts = workout.description.matchAll(
    /(\d+(?:[.,]\d+)?)\s*(km|min(?:utter)?)/gi,
  );
  return [...amounts].some(([, amount, unit]) => {
    const unitMatches = isDistance
      ? unit.toLowerCase() === "km"
      : unit.toLowerCase().startsWith("min");
    return (
      unitMatches && Math.abs(Number(amount.replace(",", ".")) - target) < 0.01
    );
  });
}
