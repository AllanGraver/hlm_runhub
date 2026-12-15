function formatSecondsPerKm(value) {
  const seconds = Number(value);
  if (!Number.isSafeInteger(seconds) || seconds < 0) return null;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")} min/km`;
}

export function formatCoachAnalysis(text) {
  if (typeof text !== "string") return "";

  const formatted = text
    .replace(/\bløberens\s+gennemsnitlige\s+tempo\b/gi, "dit gennemsnitlige tempo")
    .replace(/\bløberens\s+tempo\b/gi, "dit tempo")
    .replace(/\bløberens\b/gi, "din")
    .replace(/\bløberen\b/gi, "du")
    .replace(/\bderes\b/gi, "din")
    .replace(/\bhvor de løber\b/gi, "hvor du løber")
    .replace(/\bde løber\b/gi, "du løber")
    .replace(/\b(\d{1,4})\s*(?:–|—|-)\s*(\d{1,4})\s+sekunder?\s+(?:per|pr\.?)\s+(?:km|kilometer)\b/gi,
      (_, first, second) => {
        const start = formatSecondsPerKm(first);
        const end = formatSecondsPerKm(second);
        return start && end
          ? `${start.replace(" min/km", "")}–${end}`
          : `${first}–${second} sekunder pr. km`;
      },
    )
    .replace(/\b(?:fra\s+|mellem\s+)?(\d{1,4})\s+(?:til|og)\s+(?:omkring\s+)?(\d{1,4})\s+sekunder?\s+(?:per|pr\.?)\s+(?:km|kilometer)\b/gi,
      (_, first, second) => {
        const start = formatSecondsPerKm(first);
        const end = formatSecondsPerKm(second);
        return start && end
          ? `${start.replace(" min/km", "")}–${end}`
          : `${first}–${second} sekunder pr. km`;
      },
    )
    .replace(/\bmellem\s+(?:omkring\s+)?(\d{1,4})\s+og\s+(?:omkring\s+)?(\d{1,4})\s+sekunder?\s+(?:per|pr\.?)\s+(?:km|kilometer)\b/gi,
      (_, first, second) => {
        const start = formatSecondsPerKm(first);
        const end = formatSecondsPerKm(second);
        return start && end
          ? `${start.replace(" min/km", "")}–${end}`
          : `${first}–${second} sekunder pr. km`;
      },
    )
    .replace(/\b(\d{1,4})\s+sekunder\s+(?:per|pr\.?)\s+(?:km|kilometer)\b/gi, (_, seconds) =>
      formatSecondsPerKm(seconds) ?? `${seconds} sekunder pr. km`,
    )
    .replace(/\b(\d{1,4})\s+sekund\s+(?:per|pr\.?)\s+(?:km|kilometer)\b/gi, (_, seconds) =>
      formatSecondsPerKm(seconds) ?? `${seconds} sekund pr. km`,
    );

  return formatted
    .replace(/(^|[.!?]\s+)([a-zæøå])/g, (_, prefix, letter) => `${prefix}${letter.toLocaleUpperCase("da-DK")}`);
}
