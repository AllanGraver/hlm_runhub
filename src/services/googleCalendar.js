export const GOOGLE_CALENDAR_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? "";

const GOOGLE_IDENTITY_SCRIPT =
  "https://accounts.google.com/gsi/client";
const GOOGLE_CALENDAR_API =
  "https://www.googleapis.com/calendar/v3/calendars/primary/events";
const GOOGLE_CALENDAR_SCOPE =
  "https://www.googleapis.com/auth/calendar.events.owned";

let identityServicesPromise;

class GoogleCalendarApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export function loadGoogleIdentityServices() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (identityServicesPromise) return identityServicesPromise;

  identityServicesPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GOOGLE_IDENTITY_SCRIPT;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.oauth2) {
        resolve();
      } else {
        identityServicesPromise = undefined;
        reject(new Error("Google-login kunne ikke indlæses."));
      }
    };
    script.onerror = () => {
      identityServicesPromise = undefined;
      reject(new Error("Google-login kunne ikke indlæses."));
    };
    document.head.append(script);
  });

  return identityServicesPromise;
}

export function requestGoogleCalendarAccessToken() {
  return new Promise((resolve, reject) => {
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CALENDAR_CLIENT_ID,
      scope: GOOGLE_CALENDAR_SCOPE,
      callback: (response) => {
        if (response.error) {
          reject(
            new Error(
              response.error_description ??
                "Google-kontoen gav ikke adgang til kalenderen.",
            ),
          );
          return;
        }
        if (!response.access_token) {
          reject(new Error("Google-login returnerede ikke en adgangsnøgle."));
          return;
        }
        resolve(response.access_token);
      },
      error_callback: (error) => {
        reject(new Error(error.message ?? "Google-login blev afbrudt."));
      },
    });
    tokenClient.requestAccessToken();
  });
}

async function calendarApi(path, accessToken, options = {}) {
  const response = await fetch(`${GOOGLE_CALENDAR_API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new GoogleCalendarApiError(
      result?.error?.message ??
        `Google Kalender svarede med HTTP ${response.status}.`,
      response.status,
    );
  }
  return result;
}

async function makeEventId(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await window.crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function syncGoogleCalendarEvents(
  accessToken,
  planId,
  events,
  onProgress = () => {},
) {
  let created = 0;
  let updated = 0;

  try {
    for (const [index, event] of events.entries()) {
      const id = await makeEventId(
        `hlm-runhub:${planId}:${event.week}:${event.day}`,
      );
      const calendarEvent = {
        id,
        summary: event.summary,
        description: event.description,
        start: event.start,
        end: event.end,
        extendedProperties: {
          private: {
            hlmRunHubSource: "runhub",
            hlmRunHubPlanId: String(planId),
          },
        },
      };

      try {
        await calendarApi("", accessToken, {
          method: "POST",
          body: JSON.stringify(calendarEvent),
        });
        created += 1;
      } catch (error) {
        if (!(error instanceof GoogleCalendarApiError) || error.status !== 409) {
          throw error;
        }

        const existing = await calendarApi(`/${id}`, accessToken);
        const privateProperties = existing.extendedProperties?.private;
        if (
          privateProperties?.hlmRunHubSource !== "runhub" ||
          privateProperties.hlmRunHubPlanId !== String(planId)
        ) {
          throw new Error(
            "Et kalenderpas med samme id tilhører ikke RunHub. Ingen eksisterende begivenhed blev ændret.",
          );
        }

        const { id: _existingId, ...updates } = calendarEvent;
        await calendarApi(`/${id}`, accessToken, {
          method: "PATCH",
          body: JSON.stringify(updates),
        });
        updated += 1;
      }

      onProgress(index + 1, events.length);
    }
  } catch (error) {
    throw new Error(
      `Synkroniseringen stoppede efter ${created + updated} af ${events.length} pas: ${error.message}`,
      { cause: error },
    );
  }

  return { created, updated };
}
