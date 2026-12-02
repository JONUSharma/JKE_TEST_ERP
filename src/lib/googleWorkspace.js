import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import firebaseConfig from "../../firebase-applet-config.json";

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

export const WORKSPACE_SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/meetings.space.created",
  "https://www.googleapis.com/auth/meetings.space.readonly",
  "https://www.googleapis.com/auth/tasks",
  "https://www.googleapis.com/auth/chat.spaces.readonly",
  "https://www.googleapis.com/auth/chat.messages",
];

// Cache OAuth access token in memory ONLY (never in localStorage or sessionStorage)
let cachedAccessToken = null;
let cachedGoogleUser = null;
const listeners = new Set();

function notify() {
  for (const fn of listeners) {
    try {
      fn({ token: cachedAccessToken, user: cachedGoogleUser });
    } catch {
      // ignore
    }
  }
}

export function subscribeWorkspaceAuth(cb) {
  listeners.add(cb);
  cb({ token: cachedAccessToken, user: cachedGoogleUser });
  return () => listeners.delete(cb);
}

export function getWorkspaceAccessToken() {
  return cachedAccessToken;
}

export const getGoogleToken = getWorkspaceAccessToken;

export function getWorkspaceUser() {
  return cachedGoogleUser;
}

export function getGoogleUserEmail() {
  return cachedGoogleUser?.email || "";
}

export async function connectGoogleWorkspace(extraScopes = []) {
  const provider = new GoogleAuthProvider();
  const allScopes = Array.from(new Set([...WORKSPACE_SCOPES, ...extraScopes]));
  allScopes.forEach((s) => provider.addScope(s));
  provider.setCustomParameters({ prompt: "consent" });

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  cachedAccessToken = credential?.accessToken || null;
  cachedGoogleUser = {
    uid: result.user.uid,
    email: result.user.email,
    displayName: result.user.displayName,
    photoURL: result.user.photoURL,
  };
  notify();
  return { token: cachedAccessToken, user: cachedGoogleUser };
}

export async function disconnectGoogleWorkspace() {
  cachedAccessToken = null;
  cachedGoogleUser = null;
  try {
    await signOut(auth);
  } catch {
    // ignore
  }
  notify();
}

function encodeBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// ---------------- GMAIL API ----------------
export async function listGmailMessages(maxResults = 15, q = "") {
  if (!cachedAccessToken) throw new Error("Google Workspace not connected");
  const url = new URL("https://gmail.googleapis.com/gmail/v1/users/me/messages");
  url.searchParams.set("maxResults", String(maxResults));
  if (q) url.searchParams.set("q", q);
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${cachedAccessToken}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || "Failed to fetch Gmail messages");
  }
  const data = await res.json();
  const msgs = data.messages || [];
  const details = await Promise.all(
    msgs.slice(0, 12).map(async (m) => {
      const r = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`, {
        headers: { Authorization: `Bearer ${cachedAccessToken}` },
      });
      if (!r.ok) return { id: m.id, snippet: "" };
      const d = await r.json();
      const hdrs = d.payload?.headers || [];
      const getH = (name) => hdrs.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || "";
      return {
        id: d.id,
        threadId: d.threadId,
        snippet: d.snippet,
        subject: getH("Subject") || "(no subject)",
        from: getH("From"),
        date: getH("Date"),
      };
    })
  );
  return details;
}

export const gmailListMessages = listGmailMessages;

export async function sendGmailMessage({ to, subject, bodyHtml }) {
  if (!cachedAccessToken) throw new Error("Google Workspace not connected");
  const mime = [
    `To: ${to}`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    'Content-Type: text/html; charset="UTF-8"',
    "",
    bodyHtml,
  ].join("\r\n");
  const raw = encodeBase64Url(mime);
  const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cachedAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || "Failed to send email via Gmail API");
  }
  return await res.json();
}

// ---------------- GOOGLE CALENDAR API ----------------
export async function listCalendarEvents(maxResults = 20) {
  if (!cachedAccessToken) throw new Error("Google Workspace not connected");
  const url = new URL("https://www.googleapis.com/calendar/v3/calendars/primary/events");
  url.searchParams.set("maxResults", String(maxResults));
  url.searchParams.set("singleEvents", "true");
  url.searchParams.set("orderBy", "startTime");
  url.searchParams.set("timeMin", new Date(Date.now() - 7 * 86400000).toISOString());
  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${cachedAccessToken}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || "Failed to load Google Calendar events");
  }
  const data = await res.json();
  return data.items || [];
}

export async function createCalendarEvent({ summary, description, startDateTime, endDateTime, attendees = [] }) {
  if (!cachedAccessToken) throw new Error("Google Workspace not connected");
  const res = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cachedAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      summary,
      description,
      start: { dateTime: new Date(startDateTime).toISOString() },
      end: { dateTime: new Date(endDateTime).toISOString() },
      attendees: attendees.filter(Boolean).map((email) => ({ email: email.trim() })),
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || "Failed to create Google Calendar event");
  }
  return await res.json();
}

// ---------------- GOOGLE MEET API ----------------
export async function createMeetSpace() {
  if (!cachedAccessToken) throw new Error("Google Workspace not connected");
  const res = await fetch("https://meet.googleapis.com/v2/spaces", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cachedAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({}),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || "Failed to create Google Meet space");
  }
  return await res.json(); // { name, meetingUri, meetingCode }
}

// ---------------- GOOGLE TASKS API ----------------
export async function listGoogleTasks() {
  if (!cachedAccessToken) throw new Error("Google Workspace not connected");
  const res = await fetch("https://tasks.googleapis.com/tasks/v1/lists/@default/tasks?showCompleted=true&maxResults=50", {
    headers: { Authorization: `Bearer ${cachedAccessToken}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || "Failed to list Google Tasks");
  }
  const data = await res.json();
  return data.items || [];
}

export async function createGoogleTask({ title, notes, due }) {
  if (!cachedAccessToken) throw new Error("Google Workspace not connected");
  const body = { title, notes: notes || "" };
  if (due) body.due = new Date(due).toISOString();
  const res = await fetch("https://tasks.googleapis.com/tasks/v1/lists/@default/tasks", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cachedAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || "Failed to create Google Task");
  }
  return await res.json();
}

export async function toggleGoogleTask(taskId, completed) {
  if (!cachedAccessToken) throw new Error("Google Workspace not connected");
  const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/@default/tasks/${taskId}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${cachedAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status: completed ? "completed" : "needsAction" }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || "Failed to update Google Task");
  }
  return await res.json();
}

// ---------------- GOOGLE CHAT API ----------------
export async function listGoogleChatSpaces() {
  if (!cachedAccessToken) throw new Error("Google Workspace not connected");
  const res = await fetch("https://chat.googleapis.com/v1/spaces", {
    headers: { Authorization: `Bearer ${cachedAccessToken}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const error = new Error(err?.error?.message || "Google Chat API requires a Google Workspace organization and configured Chat App.");
    error.status = res.status;
    throw error;
  }
  const data = await res.json();
  return data.spaces || [];
}

export async function listGoogleChatMessages(spaceName) {
  if (!cachedAccessToken) throw new Error("Google Workspace not connected");
  const res = await fetch(`https://chat.googleapis.com/v1/${spaceName}/messages?pageSize=25`, {
    headers: { Authorization: `Bearer ${cachedAccessToken}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || "Failed to fetch Google Chat messages");
  }
  const data = await res.json();
  return data.messages || [];
}

export async function sendGoogleChatMessage(spaceName, text) {
  if (!cachedAccessToken) throw new Error("Google Workspace not connected");
  const res = await fetch(`https://chat.googleapis.com/v1/${spaceName}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cachedAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || "Failed to send Google Chat message");
  }
  return await res.json();
}
