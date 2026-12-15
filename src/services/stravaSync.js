export function buildStravaActivityUrl({ page, perPage, after = null }) {
  const params = new URLSearchParams({
    page: String(page),
    perPage: String(perPage),
  });
  if (after !== null) params.set("after", String(after));
  return `/api/runhub/activities?${params.toString()}`;
}

export function mergeStravaActivities(existingActivities, importedActivities, fullImport) {
  if (fullImport) return [...importedActivities].sort(sortNewestFirst);

  const activityMap = new Map(
    existingActivities.map((activity) => [String(activity.id), activity]),
  );
  importedActivities.forEach((activity) => {
    activityMap.set(String(activity.id), activity);
  });
  return [...activityMap.values()].sort(sortNewestFirst);
}

function sortNewestFirst(first, second) {
  const firstDate = new Date(first.startDateLocal ?? first.startDate ?? 0).getTime();
  const secondDate = new Date(second.startDateLocal ?? second.startDate ?? 0).getTime();
  return secondDate - firstDate;
}
