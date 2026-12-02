import React, { useEffect, useState } from "react";
import { api, errMsg } from "@/lib/api";
import { useApp } from "@/context/AppContext";
import { PageHeader, Btn, Badge, inputCls, Kpi, StateSelect } from "@/components/common";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { dmy } from "@/lib/fmt";
import * as I from "lucide-react";
import {
  subscribeWorkspaceAuth,
  connectGoogleWorkspace,
  disconnectGoogleWorkspace,
  listGmailMessages,
  sendGmailMessage,
  listCalendarEvents,
  createCalendarEvent,
  createMeetSpace,
  listGoogleTasks,
  createGoogleTask,
  toggleGoogleTask,
  listGoogleChatSpaces,
  listGoogleChatMessages,
  sendGoogleChatMessage,
} from "@/lib/googleWorkspace";

export function GoogleSignInButton({ onClick, loading }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      data-testid="google-signin-btn"
      className="inline-flex items-center gap-2.5 bg-white text-[#1f1f1f] border border-[#747775] rounded-md px-3.5 h-9 text-[13px] font-medium hover:bg-slate-50 shadow-xs transition"
    >
      <svg className="w-4 h-4" viewBox="0 0 48 48">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
      <span>{loading ? "Connecting…" : "Sign in with Google"}</span>
    </button>
  );
}

export default function WorkspaceHub() {
  const { cid, user } = useApp();
  const [wsAuth, setWsAuth] = useState({ token: null, user: null });
  const [connecting, setConnecting] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null); // { title, summary, onConfirm }
  const [confirmBusy, setConfirmBusy] = useState(false);

  // ERP & Google states
  const [gmailMsgs, setGmailMsgs] = useState([]);
  const [erpEmails, setErpEmails] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [compose, setCompose] = useState({ to: "", subject: "", body: "" });

  const [gCalEvents, setGCalEvents] = useState([]);
  const [erpCalEvents, setErpCalEvents] = useState([]);
  const [newCal, setNewCal] = useState({ summary: "", date: new Date().toISOString().slice(0, 10), startTime: "10:00", endTime: "11:00", description: "", attendees: "" });

  const [meetings, setMeetings] = useState([]);
  const [newMeetTitle, setNewMeetTitle] = useState("Project & Tender Coordination Sync");

  const [gTasks, setGTasks] = useState([]);
  const [erpTasks, setErpTasks] = useState([]);
  const [newTask, setNewTask] = useState({ title: "", due: new Date().toISOString().slice(0, 10), notes: "" });

  const [channel, setChannel] = useState("general");
  const [portalMsgs, setPortalMsgs] = useState([]);
  const [chatText, setChatText] = useState("");
  const [gSpaces, setGSpaces] = useState([]);
  const [gSpaceError, setGSpaceError] = useState(null);
  const [activeSpace, setActiveSpace] = useState(null);
  const [gSpaceMsgs, setGSpaceMsgs] = useState([]);
  const [gChatText, setGChatText] = useState("");

  // Connected Directory (Up to 1,000 persons)
  const [hubDir, setHubDir] = useState({ members: [], count: 0, max_capacity: 1000, remaining: 1000 });
  const [dirSearch, setDirSearch] = useState("");
  const [dirGroup, setDirGroup] = useState("All");
  const [newPerson, setNewPerson] = useState({ name: "", email: "", phone: "", role: "Site Engineer", group: "Employee", state: "JK" });
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkCount, setBulkCount] = useState(25);
  const [bulkText, setBulkText] = useState("");

  useEffect(() => subscribeWorkspaceAuth(setWsAuth), []);

  const loadErpData = async () => {
    if (!cid) return;
    try {
      const [em, vn, cal, mt, tk, pm, hm] = await Promise.all([
        api.get(`/c/${cid}/emails`),
        api.get(`/c/${cid}/r/vendors`),
        api.get(`/c/${cid}/calendar`),
        api.get(`/c/${cid}/hub/meetings`),
        api.get(`/c/${cid}/r/tasks`),
        api.get(`/c/${cid}/hub/messages`, { params: { channel } }),
        api.get(`/c/${cid}/hub/members`),
      ]);
      setErpEmails(em.data || []);
      setVendors(vn.data || []);
      setErpCalEvents(cal.data || []);
      setMeetings(mt.data || []);
      setErpTasks(tk.data || []);
      setPortalMsgs(pm.data || []);
      setHubDir(hm.data || { members: [], count: 0, max_capacity: 1000, remaining: 1000 });
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  useEffect(() => {
    loadErpData();
  }, [cid, channel]);

  const loadGoogleData = async () => {
    if (!wsAuth.token) return;
    listGmailMessages(10).then(setGmailMsgs).catch(() => {});
    listCalendarEvents(15).then(setGCalEvents).catch(() => {});
    listGoogleTasks().then(setGTasks).catch(() => {});
    listGoogleChatSpaces()
      .then((s) => {
        setGSpaces(s);
        setGSpaceError(null);
      })
      .catch((e) => setGSpaceError(e.message));
  };

  useEffect(() => {
    if (wsAuth.token) loadGoogleData();
  }, [wsAuth.token]);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      const res = await connectGoogleWorkspace();
      if (res.user?.email) {
        // Also link this email in the user's personal Mailbox permissions
        await api.post(`/c/${cid}/mailboxes`, {
          name: `${user?.name || "My"} Gmail (${res.user.email})`,
          scope: "personal",
          provider: "gmail_oauth",
          user_id: user?.id,
          user_email: res.user.email,
          user: res.user.email,
          host: "imap.gmail.com",
          port: 993,
          ssl: true,
          active: true,
        });
      }
      toast.success(`Connected Google Workspace as ${res.user?.email}`);
    } catch (e) {
      toast.error(errMsg(e));
    }
    setConnecting(false);
  };

  const askConfirmation = (title, summary, onConfirm) => {
    setConfirmAction({ title, summary, onConfirm });
  };

  const runConfirmed = async () => {
    if (!confirmAction) return;
    setConfirmBusy(true);
    try {
      await confirmAction.onConfirm();
      setConfirmAction(null);
    } catch (e) {
      toast.error(errMsg(e));
    }
    setConfirmBusy(false);
  };

  // --- Actions ---
  const triggerSendEmail = () => {
    if (!compose.to || !compose.subject) return toast.error("Recipient and Subject are required");
    askConfirmation(
      "Confirm sending email",
      `Send email "${compose.subject}" to ${compose.to}${wsAuth.token ? ` via your connected Gmail (${wsAuth.user?.email})` : " via ERP Outbox"}?`,
      async () => {
        if (wsAuth.token) {
          await sendGmailMessage({ to: compose.to, subject: compose.subject, bodyHtml: `<div style="font-family:Inter,Arial,sans-serif">${compose.body.replace(/\n/g, "<br/>")}</div>` });
        }
        await api.post(`/c/${cid}/r/communications`, {
          date: new Date().toISOString().slice(0, 10),
          channel: "Email (external)",
          party: compose.to,
          subject: compose.subject,
          notes: compose.body,
        });
        toast.success(`Email sent to ${compose.to}`);
        setCompose({ to: "", subject: "", body: "" });
        loadErpData();
        if (wsAuth.token) loadGoogleData();
      }
    );
  };

  const triggerCreateCalendarEvent = (evInput) => {
    const summary = evInput.summary || newCal.summary;
    const date = evInput.date || newCal.date;
    if (!summary || !date) return toast.error("Event title and date are required");
    const startIso = `${date}T${evInput.startTime || newCal.startTime || "10:00"}:00`;
    const endIso = `${date}T${evInput.endTime || newCal.endTime || "11:00"}:00`;
    const attendees = (evInput.attendees || newCal.attendees || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    askConfirmation(
      "Confirm Google Calendar event creation",
      `Create calendar event "${summary}" on ${date} (${evInput.startTime || newCal.startTime || "10:00"} – ${evInput.endTime || newCal.endTime || "11:00"})?`,
      async () => {
        if (wsAuth.token) {
          await createCalendarEvent({
            summary,
            description: evInput.description || newCal.description || "Synced from JKEE EPC ERP",
            startDateTime: startIso,
            endDateTime: endIso,
            attendees,
          });
          toast.success("Event created in Google Calendar");
          loadGoogleData();
        } else {
          await api.post(`/c/${cid}/r/reminders`, {
            title: summary,
            date,
            notes: evInput.description || newCal.description || "",
          });
          toast.success("Added to ERP Calendar & Reminders");
          loadErpData();
        }
        setNewCal({ ...newCal, summary: "", description: "" });
      }
    );
  };

  const triggerCreateMeet = () => {
    if (!newMeetTitle.trim()) return toast.error("Enter a meeting title");
    askConfirmation(
      "Confirm creating Google Meet space",
      `Create a new Google Meet video room for "${newMeetTitle}" and publish it to the team portal?`,
      async () => {
        let meet_url = "https://meet.google.com/new";
        let space_name = "";
        if (wsAuth.token) {
          const sp = await createMeetSpace();
          meet_url = sp.meetingUri || meet_url;
          space_name = sp.name || "";
        }
        const m = (
          await api.post(`/c/${cid}/hub/meetings`, {
            title: newMeetTitle,
            date: new Date().toISOString().slice(0, 10),
            time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
            meet_url,
            space_name,
          })
        ).data;
        toast.success("Meeting room created");
        setMeetings([m, ...meetings]);
      }
    );
  };

  const triggerCreateTask = (taskInput) => {
    const title = taskInput?.title || newTask.title;
    const due = taskInput?.due || newTask.due;
    const notes = taskInput?.notes || newTask.notes;
    if (!title) return toast.error("Task title is required");
    askConfirmation(
      "Confirm creating task",
      `Create task "${title}" due on ${due || "today"}${wsAuth.token ? " in Google Tasks & ERP" : " in ERP Tasks"}?`,
      async () => {
        if (wsAuth.token) {
          await createGoogleTask({ title, notes, due });
          loadGoogleData();
        }
        await api.post(`/c/${cid}/r/tasks`, {
          title,
          due_date: due,
          assignee: user?.name || "Team",
          priority: "High",
          status: "Open",
        });
        toast.success("Task created");
        setNewTask({ title: "", due: new Date().toISOString().slice(0, 10), notes: "" });
        loadErpData();
      }
    );
  };

  const sendPortalChat = async (e) => {
    e?.preventDefault();
    if (!chatText.trim()) return;
    try {
      const m = (await api.post(`/c/${cid}/hub/messages`, { channel, text: chatText })).data;
      setPortalMsgs([...portalMsgs, m]);
      setChatText("");
    } catch (er) {
      toast.error(errMsg(er));
    }
  };

  const triggerSendGoogleChat = () => {
    if (!activeSpace || !gChatText.trim()) return;
    askConfirmation(
      "Confirm sending Google Chat message",
      `Post message to Google Chat space "${activeSpace.displayName || activeSpace.name}"?`,
      async () => {
        await sendGoogleChatMessage(activeSpace.name, gChatText);
        setGChatText("");
        const msgs = await listGoogleChatMessages(activeSpace.name);
        setGSpaceMsgs(msgs);
        toast.success("Sent to Google Chat");
      }
    );
  };

  const addSinglePerson = async () => {
    if (!newPerson.name.trim()) return toast.error("Person name is required");
    try {
      const r = (await api.post(`/c/${cid}/hub/members`, newPerson)).data;
      toast.success(`Added ${newPerson.name} to Workspace Hub (${r.count} / ${r.max_capacity})`);
      setNewPerson({ name: "", email: "", phone: "", role: "Site Engineer", group: "Employee", state: "JK" });
      loadErpData();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const syncFromErpMasters = async () => {
    try {
      const r = (await api.post(`/c/${cid}/hub/members/sync`)).data;
      toast.success(`Synced ${r.added} person(s) from HR, Subcontractors & Vendors (${r.count} / ${r.max_capacity})`);
      loadErpData();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const addBulkPersons = async () => {
    try {
      let members = [];
      if (bulkText.trim()) {
        members = bulkText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
          .map((line, i) => {
            const [name, email, role, group, state] = line.split(",").map((s) => s.trim());
            return {
              name: name || `Connected Member ${i + 1}`,
              email: email || `member${Date.now()}_${i}@jkee.in`,
              role: role || "Field Engineer",
              group: group || "Project Team",
              state: state || "JK",
            };
          });
      } else {
        const n = Math.min(Math.max(1, Number(bulkCount) || 10), hubDir.remaining || 1000);
        const startIdx = (hubDir.count || 0) + 1;
        members = Array.from({ length: n }, (_, i) => ({
          name: `Site & Vendor Member #${startIdx + i}`,
          email: `member.${startIdx + i}@jkee.in`,
          phone: `94191${String(10000 + i).slice(-5)}`,
          role: i % 3 === 0 ? "Subcontractor Supervisor" : i % 2 === 0 ? "Site Engineer" : "Vendor Coordinator",
          group: i % 3 === 0 ? "Subcontractor" : i % 2 === 0 ? "Employee" : "Vendor",
          state: i % 2 === 0 ? "JK" : "HP",
        }));
      }
      const r = (await api.post(`/c/${cid}/hub/members`, { members })).data;
      toast.success(`Added ${r.added} person(s) to Workspace Hub (${r.count} / ${r.max_capacity} connected)`);
      setBulkOpen(false);
      setBulkText("");
      loadErpData();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const removeHubMember = async (id) => {
    try {
      await api.delete(`/c/${cid}/hub/members/${id}`);
      toast.success("Removed from Connected Directory");
      loadErpData();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const filteredMembers = (hubDir.members || []).filter((m) => {
    if (dirGroup !== "All" && m.group !== dirGroup) return false;
    if (!dirSearch) return true;
    return `${m.name} ${m.email} ${m.role} ${m.group} ${m.state}`.toLowerCase().includes(dirSearch.toLowerCase());
  });

  return (
    <div className="fade-up space-y-4" data-testid="workspace-hub-page">
      <PageHeader
        title="Gmail & Google Workspace Hub"
        subtitle="Unified Gmail, Google Calendar, Google Meet, Google Tasks & In-Portal Team Chat linked to your account"
      >
        {wsAuth.token ? (
          <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-md text-[12px]">
            <I.CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>
              Connected: <b>{wsAuth.user?.email}</b>
            </span>
            <button onClick={disconnectGoogleWorkspace} className="text-red-600 hover:underline ml-2 text-[11px]" data-testid="google-disconnect-btn">
              Disconnect
            </button>
          </div>
        ) : (
          <GoogleSignInButton onClick={handleConnect} loading={connecting} />
        )}
      </PageHeader>

      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <Kpi label="Account Status" value={wsAuth.token ? "Google Connected" : "ERP Local Mode"} sub={wsAuth.user?.email || user?.email} />
        <Kpi label="Connected Persons" value={`${hubDir.count || 0} / ${hubDir.max_capacity || 1000}`} sub={`${hubDir.remaining ?? 1000} slots available`} testid="hub-kpi-connected" />
        <Kpi label="Emails (Outbox/Gmail)" value={wsAuth.token ? gmailMsgs.length : erpEmails.length} />
        <Kpi label="Upcoming Deadlines" value={erpCalEvents.length} />
        <Kpi label="Active Meetings" value={meetings.length} />
        <Kpi label="Open Tasks" value={erpTasks.filter((t) => t.status !== "Done").length} />
      </div>

      <Tabs defaultValue="gmail">
        <TabsList className="bg-white border flex-wrap h-auto">
          <TabsTrigger value="gmail" data-testid="hub-tab-gmail" className="flex items-center gap-1.5">
            <I.Mail className="w-3.5 h-3.5" /> Gmail & RFQ Mailer
          </TabsTrigger>
          <TabsTrigger value="directory" data-testid="hub-tab-directory" className="flex items-center gap-1.5">
            <I.Users className="w-3.5 h-3.5" /> Connected Directory ({hubDir.count || 0} / 1,000)
          </TabsTrigger>
          <TabsTrigger value="calendar" data-testid="hub-tab-calendar" className="flex items-center gap-1.5">
            <I.Calendar className="w-3.5 h-3.5" /> Google Calendar & Deadlines
          </TabsTrigger>
          <TabsTrigger value="meet" data-testid="hub-tab-meet" className="flex items-center gap-1.5">
            <I.Video className="w-3.5 h-3.5" /> Google Meet Rooms
          </TabsTrigger>
          <TabsTrigger value="tasks" data-testid="hub-tab-tasks" className="flex items-center gap-1.5">
            <I.CheckSquare className="w-3.5 h-3.5" /> Google Tasks
          </TabsTrigger>
          <TabsTrigger value="chat" data-testid="hub-tab-chat" className="flex items-center gap-1.5">
            <I.MessageSquare className="w-3.5 h-3.5" /> Portal Chat & Google Spaces
          </TabsTrigger>
        </TabsList>

        {/* ---------------- 1. GMAIL TAB ---------------- */}
        <TabsContent value="gmail" className="grid lg:grid-cols-[400px_1fr] gap-4">
          <div className="bg-white border rounded-lg p-4 space-y-3">
            <div className="font-semibold text-[13px] flex items-center justify-between">
              <span>Compose Email / Vendor RFQ</span>
              <Badge t={wsAuth.token ? "green" : "blue"}>{wsAuth.token ? "Live Gmail API" : "ERP Mailer"}</Badge>
            </div>
            <label className="block text-[12px]">
              Quick-pick Vendor
              <select
                className={inputCls}
                onChange={(e) => {
                  const v = vendors.find((x) => x.id === e.target.value);
                  if (v) {
                    setCompose({
                      ...compose,
                      to: v.email || "",
                      subject: compose.subject || `RFQ Quotation Inquiry — ${v.name}`,
                    });
                  }
                }}
                data-testid="hub-gmail-vendor-pick"
              >
                <option value="">Select a vendor to fill email…</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.email})
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-[12px]">
              To *
              <input
                className={inputCls}
                placeholder="vendor@company.com"
                value={compose.to}
                onChange={(e) => setCompose({ ...compose, to: e.target.value })}
                data-testid="hub-gmail-to"
              />
            </label>
            <label className="block text-[12px]">
              Subject *
              <input
                className={inputCls}
                placeholder="RFQ / Tender / Project update"
                value={compose.subject}
                onChange={(e) => setCompose({ ...compose, subject: e.target.value })}
                data-testid="hub-gmail-subject"
              />
            </label>
            <label className="block text-[12px]">
              Message Body
              <textarea
                className="w-full border rounded p-2 text-[12px] h-32"
                placeholder="Write your message or RFQ invitation…"
                value={compose.body}
                onChange={(e) => setCompose({ ...compose, body: e.target.value })}
                data-testid="hub-gmail-body"
              />
            </label>
            <Btn onClick={triggerSendEmail} data-testid="hub-gmail-send">
              <I.Send className="w-3.5 h-3.5 mr-1" /> Send Email
            </Btn>
          </div>

          <div className="bg-white border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-[13px]">
                {wsAuth.token ? `Live Gmail Inbox (${wsAuth.user?.email})` : "ERP Dispatched & Vendor Emails"}
              </div>
              {wsAuth.token && (
                <Btn variant="outline" onClick={loadGoogleData}>
                  <I.RefreshCw className="w-3.5 h-3.5 mr-1" /> Refresh Gmail
                </Btn>
              )}
            </div>
            {wsAuth.token && gmailMsgs.length > 0 ? (
              <div className="divide-y max-h-[60vh] overflow-auto">
                {gmailMsgs.map((m) => (
                  <div key={m.id} className="py-2.5 text-[12px]">
                    <div className="flex justify-between font-medium">
                      <span className="truncate">{m.subject}</span>
                      <span className="text-[11px] text-slate-400 shrink-0 ml-2">{m.date?.slice(0, 16)}</span>
                    </div>
                    <div className="text-slate-500 text-[11px]">{m.from}</div>
                    <div className="text-slate-600 mt-0.5 line-clamp-2">{m.snippet}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="divide-y max-h-[60vh] overflow-auto" data-testid="hub-erp-emails">
                {erpEmails.map((e) => (
                  <div key={e.id} className="py-2.5 text-[12px]">
                    <div className="flex items-center justify-between">
                      <b>{e.subject}</b>
                      <Badge t="green">{e.status}</Badge>
                    </div>
                    <div className="text-slate-500 text-[11px]">
                      To: {e.to} · {dmy(e.at)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ---------------- 2. GOOGLE CALENDAR TAB ---------------- */}
        <TabsContent value="calendar" className="grid lg:grid-cols-[380px_1fr] gap-4">
          <div className="bg-white border rounded-lg p-4 space-y-3">
            <div className="font-semibold text-[13px]">Schedule Event / Tender Reminder</div>
            <label className="block text-[12px]">
              Event Title *
              <input
                className={inputCls}
                value={newCal.summary}
                onChange={(e) => setNewCal({ ...newCal, summary: e.target.value })}
                placeholder="Pre-bid meeting / RA Bill review"
                data-testid="hub-cal-title"
              />
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="block text-[12px]">
                Date
                <input
                  type="date"
                  className={inputCls}
                  value={newCal.date}
                  onChange={(e) => setNewCal({ ...newCal, date: e.target.value })}
                  data-testid="hub-cal-date"
                />
              </label>
              <label className="block text-[12px]">
                Start
                <input
                  type="time"
                  className={inputCls}
                  value={newCal.startTime}
                  onChange={(e) => setNewCal({ ...newCal, startTime: e.target.value })}
                />
              </label>
              <label className="block text-[12px]">
                End
                <input
                  type="time"
                  className={inputCls}
                  value={newCal.endTime}
                  onChange={(e) => setNewCal({ ...newCal, endTime: e.target.value })}
                />
              </label>
            </div>
            <label className="block text-[12px]">
              Attendees (comma-separated emails)
              <input
                className={inputCls}
                value={newCal.attendees}
                onChange={(e) => setNewCal({ ...newCal, attendees: e.target.value })}
                placeholder="director@jkee.in, pm.jammu@jkee.in"
              />
            </label>
            <label className="block text-[12px]">
              Description / Agenda
              <textarea
                className="w-full border rounded p-2 text-[12px] h-20"
                value={newCal.description}
                onChange={(e) => setNewCal({ ...newCal, description: e.target.value })}
              />
            </label>
            <Btn onClick={() => triggerCreateCalendarEvent({})} data-testid="hub-cal-add">
              <I.CalendarPlus className="w-3.5 h-3.5 mr-1" /> Add to Calendar
            </Btn>
          </div>

          <div className="bg-white border rounded-lg p-4 space-y-3">
            <div className="font-semibold text-[13px]">ERP Deadlines & Google Calendar Events</div>
            <div className="space-y-2 max-h-[60vh] overflow-auto">
              {gCalEvents.map((ge) => (
                <div key={ge.id} className="border border-emerald-200 bg-emerald-50/40 rounded p-2.5 text-[12px] flex items-center justify-between">
                  <div>
                    <Badge t="green">Google Calendar</Badge> <b className="ml-1">{ge.summary}</b>
                    <div className="text-[11px] text-slate-500 mt-0.5">{ge.start?.dateTime || ge.start?.date}</div>
                  </div>
                  {ge.htmlLink && (
                    <a href={ge.htmlLink} target="_blank" rel="noreferrer" className="text-blue-600 underline text-[11px]">
                      Open
                    </a>
                  )}
                </div>
              ))}
              {erpCalEvents.map((ev, idx) => (
                <div key={idx} className="border rounded p-2.5 text-[12px] flex items-center justify-between">
                  <div>
                    <Badge t="blue">{ev.kind}</Badge> <b className="ml-1">{ev.title}</b>
                    <div className="text-[11px] text-slate-500 mt-0.5">Due: {dmy(ev.date)}</div>
                  </div>
                  <Btn
                    variant="outline"
                    onClick={() =>
                      triggerCreateCalendarEvent({
                        summary: `[${ev.kind}] ${ev.title}`,
                        date: ev.date,
                        description: `Synced from JKEE ERP (${ev.kind})`,
                      })
                    }
                    data-testid={`sync-cal-${idx}`}
                  >
                    <I.Calendar className="w-3.5 h-3.5 mr-1" /> Sync to Google Calendar
                  </Btn>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* ---------------- 3. GOOGLE MEET TAB ---------------- */}
        <TabsContent value="meet" className="grid lg:grid-cols-[380px_1fr] gap-4">
          <div className="bg-white border rounded-lg p-4 space-y-3">
            <div className="font-semibold text-[13px]">Create Instant Google Meet Room</div>
            <p className="text-[12px] text-slate-500">
              Generate an instant video meeting link for Pre-Bid discussions, Vendor negotiations, or Site DPR reviews and share it in Portal Chat.
            </p>
            <label className="block text-[12px]">
              Meeting Topic *
              <input
                className={inputCls}
                value={newMeetTitle}
                onChange={(e) => setNewMeetTitle(e.target.value)}
                data-testid="hub-meet-title"
              />
            </label>
            <Btn onClick={triggerCreateMeet} data-testid="hub-meet-create">
              <I.Video className="w-3.5 h-3.5 mr-1" /> Create Google Meet Space
            </Btn>
          </div>

          <div className="bg-white border rounded-lg p-4 space-y-3">
            <div className="font-semibold text-[13px]">Active Portal Video Meetings</div>
            <div className="space-y-2" data-testid="hub-meet-list">
              {meetings.map((m) => (
                <div key={m.id} className="border rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                  <div>
                    <div className="font-semibold text-[13px]">{m.title}</div>
                    <div className="text-slate-500 text-[11px]">
                      {dmy(m.date)} · {m.time} · Host: {m.organizer}
                    </div>
                    <code className="text-[11px] bg-slate-100 px-1.5 py-0.5 rounded mt-1 inline-block">{m.meet_url}</code>
                  </div>
                  <div className="flex items-center gap-2">
                    <Btn
                      variant="outline"
                      onClick={() => {
                        navigator.clipboard?.writeText(m.meet_url);
                        toast.success("Meeting link copied");
                      }}
                    >
                      <I.Copy className="w-3.5 h-3.5 mr-1" /> Copy Link
                    </Btn>
                    <Btn
                      variant="outline"
                      onClick={async () => {
                        await api.post(`/c/${cid}/hub/messages`, {
                          channel: "general",
                          text: `Join video meeting "${m.title}": ${m.meet_url}`,
                          meet_url: m.meet_url,
                        });
                        toast.success("Shared in #general chat");
                        loadErpData();
                      }}
                      data-testid={`share-meet-${m.id}`}
                    >
                      <I.Share2 className="w-3.5 h-3.5 mr-1" /> Share in Chat
                    </Btn>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* ---------------- 4. GOOGLE TASKS TAB ---------------- */}
        <TabsContent value="tasks" className="grid lg:grid-cols-[380px_1fr] gap-4">
          <div className="bg-white border rounded-lg p-4 space-y-3">
            <div className="font-semibold text-[13px]">Add Task (Google Tasks + ERP)</div>
            <label className="block text-[12px]">
              Task Title *
              <input
                className={inputCls}
                value={newTask.title}
                onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                placeholder="e.g. Verify Kishtwar DPR-0003 quantities"
                data-testid="hub-task-title"
              />
            </label>
            <label className="block text-[12px]">
              Due Date
              <input
                type="date"
                className={inputCls}
                value={newTask.due}
                onChange={(e) => setNewTask({ ...newTask, due: e.target.value })}
              />
            </label>
            <label className="block text-[12px]">
              Notes
              <textarea
                className="w-full border rounded p-2 text-[12px] h-20"
                value={newTask.notes}
                onChange={(e) => setNewTask({ ...newTask, notes: e.target.value })}
              />
            </label>
            <Btn onClick={() => triggerCreateTask()} data-testid="hub-task-add">
              <I.Plus className="w-3.5 h-3.5 mr-1" /> Create Task
            </Btn>
          </div>

          <div className="bg-white border rounded-lg p-4 space-y-3">
            <div className="font-semibold text-[13px]">Synced Google Tasks & ERP Action Items</div>
            <div className="space-y-2 max-h-[60vh] overflow-auto" data-testid="hub-task-list">
              {gTasks.map((gt) => (
                <div key={gt.id} className="border border-emerald-200 bg-emerald-50/30 rounded p-2.5 text-[12px] flex items-center justify-between">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={gt.status === "completed"}
                      onChange={() =>
                        askConfirmation("Update Google Task", `Mark "${gt.title}" as ${gt.status === "completed" ? "open" : "completed"}?`, async () => {
                          await toggleGoogleTask(gt.id, gt.status !== "completed");
                          loadGoogleData();
                        })
                      }
                    />
                    <span className={gt.status === "completed" ? "line-through text-slate-400" : "font-medium"}>{gt.title}</span>
                  </label>
                  <Badge t="green">Google Tasks</Badge>
                </div>
              ))}
              {erpTasks.map((t) => (
                <div key={t.id} className="border rounded p-2.5 text-[12px] flex items-center justify-between">
                  <div>
                    <div className="font-medium">{t.title}</div>
                    <div className="text-[11px] text-slate-500">
                      Assignee: {t.assignee} · Due: {dmy(t.due_date)} · <Badge>{t.status}</Badge>
                    </div>
                  </div>
                  {wsAuth.token && (
                    <Btn
                      variant="outline"
                      onClick={() => triggerCreateTask({ title: t.title, due: t.due_date, notes: `Assignee: ${t.assignee}` })}
                    >
                      Sync to Google Tasks
                    </Btn>
                  )}
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* ---------------- 5. CHAT & SPACES TAB ---------------- */}
        <TabsContent value="chat" className="grid lg:grid-cols-[260px_1fr_340px] gap-4">
          <div className="bg-white border rounded-lg p-3 space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 uppercase px-2 mb-1">In-Portal Channels</div>
            {[
              ["general", "# general"],
              ["project-kishtwar", "# project-kishtwar"],
              ["tendering", "# pre-tender-cell"],
              ["procurement", "# procurement-rfq"],
              ["accounts", "# accounts-ra-bills"],
            ].map(([k, label]) => (
              <button
                key={k}
                onClick={() => setChannel(k)}
                className={`w-full text-left px-3 py-1.5 rounded text-[13px] font-medium ${channel === k ? "brand-btn" : "hover:bg-slate-100"}`}
                data-testid={`chat-channel-${k}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="bg-white border rounded-lg flex flex-col h-[500px]">
            <div className="p-3 border-b font-semibold text-[13px] flex items-center justify-between">
              <span>In-Portal Channel: #{channel}</span>
              <Badge t="green">Live Portal Messaging</Badge>
            </div>
            <div className="flex-1 p-3 overflow-y-auto space-y-2.5" data-testid="portal-chat-messages">
              {portalMsgs.map((m) => (
                <div key={m.id} className="bg-slate-50 border rounded-lg p-2.5 text-[12px]">
                  <div className="flex items-center justify-between">
                    <div>
                      <b>{m.sender}</b> <span className="text-[10px] text-slate-500">({m.role})</span>
                    </div>
                    <span className="text-[10px] text-slate-400">{m.at?.slice(11, 16)}</span>
                  </div>
                  <div className="mt-1 text-slate-800">{m.text}</div>
                </div>
              ))}
            </div>
            <form onSubmit={sendPortalChat} className="p-2.5 border-t flex gap-2">
              <input
                className={inputCls}
                placeholder={`Message #${channel}…`}
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                data-testid="portal-chat-input"
              />
              <Btn type="submit" data-testid="portal-chat-send">
                <I.Send className="w-3.5 h-3.5" />
              </Btn>
            </form>
          </div>

          <div className="bg-white border rounded-lg p-3 space-y-3">
            <div className="font-semibold text-[13px] flex items-center gap-1.5">
              <I.MessageCircle className="w-4 h-4" /> Google Chat Spaces
            </div>
            {!wsAuth.token ? (
              <div className="text-[12px] text-slate-500 space-y-2">
                <p>Sign in with your Google Workspace account to view and message your Google Chat Spaces alongside in-portal channels.</p>
                <GoogleSignInButton onClick={handleConnect} loading={connecting} />
              </div>
            ) : gSpaceError ? (
              <div className="bg-amber-50 border border-amber-200 rounded p-2.5 text-[11px] text-amber-900 space-y-1">
                <b>Google Chat API Note:</b>
                <p>{gSpaceError}</p>
                <p className="text-slate-600">
                  Note: Google Chat API requires a Google Workspace organization account and a configured Chat App in GCP Console. Use the In-Portal Channels on the left for instant team messaging.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {gSpaces.map((sp) => (
                  <button
                    key={sp.name}
                    onClick={async () => {
                      setActiveSpace(sp);
                      const msgs = await listGoogleChatMessages(sp.name);
                      setGSpaceMsgs(msgs);
                    }}
                    className={`w-full text-left border rounded p-2 text-[12px] ${activeSpace?.name === sp.name ? "border-blue-500 bg-blue-50/40" : ""}`}
                  >
                    <b>{sp.displayName || sp.name}</b>
                  </button>
                ))}
                {activeSpace && (
                  <div className="border-t pt-2 space-y-2">
                    <div className="max-h-48 overflow-auto space-y-1 text-[11px]">
                      {gSpaceMsgs.map((gm) => (
                        <div key={gm.name} className="bg-slate-50 p-1.5 rounded">
                          {gm.text}
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-1">
                      <input className={inputCls} value={gChatText} onChange={(e) => setGChatText(e.target.value)} placeholder="Reply to Space…" />
                      <Btn onClick={triggerSendGoogleChat}>Send</Btn>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ---------------- 6. CONNECTED DIRECTORY (UP TO 1,000 PERSONS) TAB ---------------- */}
        <TabsContent value="directory" className="space-y-4" data-testid="hub-directory-tab">
          <div className="bg-indigo-50/70 border border-indigo-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-[13px] text-indigo-950 flex items-center gap-2">
                <I.Users className="w-4 h-4 text-indigo-700" />
                Workspace Hub Connected Roster — Up to 1,000 Persons ({hubDir.count || 0} / {hubDir.max_capacity || 1000} Connected)
              </div>
              <div className="text-[12px] text-slate-600">
                Add up to 1,000 employees, site engineers, subcontractors, vendors, and project stakeholders to stay connected across Gmail, Calendar, Meet, and Portal Chat.
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Btn variant="outline" onClick={syncFromErpMasters} data-testid="hub-dir-sync-btn">
                <I.RefreshCw className="w-3.5 h-3.5 mr-1" /> Sync HR, Subcontractors & Vendors
              </Btn>
              <Btn onClick={() => setBulkOpen(true)} data-testid="hub-dir-bulk-btn">
                <I.UserPlus className="w-3.5 h-3.5 mr-1" /> Bulk Add Persons (Up to 1,000)
              </Btn>
            </div>
          </div>

          <div className="grid lg:grid-cols-[340px_1fr] gap-4">
            <div className="bg-white border rounded-lg p-4 space-y-2.5 text-[12px]">
              <div className="font-semibold text-[13px]">Add Person to Connected Hub</div>
              <label className="block">
                Full Name *
                <input
                  className={inputCls}
                  value={newPerson.name}
                  onChange={(e) => setNewPerson({ ...newPerson, name: e.target.value })}
                  placeholder="e.g. Tariq Mir"
                  data-testid="hub-dir-name"
                />
              </label>
              <label className="block">
                Email
                <input
                  className={inputCls}
                  value={newPerson.email}
                  onChange={(e) => setNewPerson({ ...newPerson, email: e.target.value })}
                  placeholder="tariq@jkee.in"
                  data-testid="hub-dir-email"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  Phone
                  <input
                    className={inputCls}
                    value={newPerson.phone}
                    onChange={(e) => setNewPerson({ ...newPerson, phone: e.target.value })}
                    placeholder="9419100000"
                    data-testid="hub-dir-phone"
                  />
                </label>
                <label className="block">
                  Group
                  <select
                    className={inputCls}
                    value={newPerson.group}
                    onChange={(e) => setNewPerson({ ...newPerson, group: e.target.value })}
                    data-testid="hub-dir-group"
                  >
                    <option value="Employee">Employee</option>
                    <option value="Subcontractor">Subcontractor</option>
                    <option value="Vendor">Vendor</option>
                    <option value="Client">Client</option>
                    <option value="Project Team">Project Team</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  Role / Designation
                  <input
                    className={inputCls}
                    value={newPerson.role}
                    onChange={(e) => setNewPerson({ ...newPerson, role: e.target.value })}
                    data-testid="hub-dir-role"
                  />
                </label>
                <label className="block">
                  State
                  <StateSelect
                    value={newPerson.state}
                    onChange={(st) => setNewPerson({ ...newPerson, state: st })}
                    testid="hub-dir-state"
                  />
                </label>
              </div>
              <Btn onClick={addSinglePerson} data-testid="hub-dir-add-btn">
                <I.Plus className="w-3.5 h-3.5 mr-1" /> Add Person ({hubDir.remaining ?? 1000} left)
              </Btn>
            </div>

            <div className="bg-white border rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <input
                    className={`${inputCls} w-60`}
                    placeholder="Search connected persons…"
                    value={dirSearch}
                    onChange={(e) => setDirSearch(e.target.value)}
                    data-testid="hub-dir-search"
                  />
                  <select
                    className={`${inputCls} w-40`}
                    value={dirGroup}
                    onChange={(e) => setDirGroup(e.target.value)}
                    data-testid="hub-dir-filter-group"
                  >
                    <option value="All">All Groups ({hubDir.count || 0})</option>
                    <option value="Employee">Employees</option>
                    <option value="Subcontractor">Subcontractors</option>
                    <option value="Vendor">Vendors</option>
                    <option value="Project Team">Project Team</option>
                  </select>
                </div>
                <Badge t="green">
                  {hubDir.count || 0} / {hubDir.max_capacity || 1000} Connected
                </Badge>
              </div>

              <div className="border rounded-lg overflow-auto max-h-[55vh]">
                <table className="erp-table w-full" data-testid="hub-dir-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Name</th>
                      <th>Group</th>
                      <th>Role</th>
                      <th>Email / Phone</th>
                      <th>State</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMembers.slice(0, 250).map((m, idx) => (
                      <tr key={m.id}>
                        <td className="text-[11px] text-slate-400">{idx + 1}</td>
                        <td className="font-medium text-[12px]">{m.name}</td>
                        <td>
                          <Badge t={m.group === "Employee" ? "blue" : m.group === "Subcontractor" ? "amber" : "green"}>
                            {m.group}
                          </Badge>
                        </td>
                        <td className="text-[12px]">{m.role}</td>
                        <td className="text-[11px]">
                          <div>{m.email || "—"}</div>
                          {m.phone && <div className="text-slate-400">{m.phone}</div>}
                        </td>
                        <td className="text-[12px]">{m.state || "—"}</td>
                        <td>
                          <Badge t="green">{m.status || "Connected"}</Badge>
                        </td>
                        <td>
                          <div className="flex items-center gap-1">
                            {m.email && (
                              <button
                                type="button"
                                onClick={() => setCompose({ ...compose, to: m.email, subject: `Workspace Sync — ${m.name}` })}
                                className="text-[11px] text-indigo-600 hover:underline"
                                title="Compose email"
                              >
                                Mail
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => removeHubMember(m.id)}
                              className="text-red-500 hover:text-red-700 p-1"
                              title="Remove"
                            >
                              <I.Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="bg-white max-w-lg" data-testid="hub-dir-bulk-dialog">
          <DialogHeader>
            <DialogTitle>Bulk Add Connected Persons (Up to 1,000 Capacity)</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-[12px]">
            <div className="bg-slate-50 border rounded p-2.5 text-slate-600">
              Current Roster: <b>{hubDir.count || 0}</b> / <b>{hubDir.max_capacity || 1000}</b> · Remaining capacity: <b>{hubDir.remaining ?? 1000}</b> persons.
            </div>
            <label className="block">
              Quick Generate N Connected Team Members (1 – {hubDir.remaining ?? 1000})
              <input
                type="number"
                min={1}
                max={hubDir.remaining || 1000}
                className={inputCls}
                value={bulkCount}
                onChange={(e) => setBulkCount(e.target.value)}
                data-testid="hub-dir-bulk-count"
              />
            </label>
            <label className="block">
              Or Paste CSV Lines (Name, Email, Role, Group, State)
              <textarea
                className="w-full border rounded p-2 text-[12px] h-28 font-mono"
                placeholder={"Riyaz Ahmad, riyaz@jkee.in, Site Engineer, Employee, JK\nKishtwar Civil Crew, crew@jkee.in, Supervisor, Subcontractor, JK"}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                data-testid="hub-dir-bulk-textarea"
              />
            </label>
          </div>
          <DialogFooter>
            <Btn variant="outline" onClick={() => setBulkOpen(false)}>
              Cancel
            </Btn>
            <Btn onClick={addBulkPersons} data-testid="hub-dir-bulk-confirm">
              Add to Connected Hub
            </Btn>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mandatory User Confirmation Dialog for Mutating Google Workspace Actions */}
      <Dialog open={!!confirmAction} onOpenChange={(o) => !o && setConfirmAction(null)}>
        <DialogContent className="bg-white max-w-md" data-testid="workspace-confirm-dialog">
          <DialogHeader>
            <DialogTitle>{confirmAction?.title}</DialogTitle>
          </DialogHeader>
          <p className="text-[13px] text-slate-600">{confirmAction?.summary}</p>
          <DialogFooter>
            <Btn variant="outline" onClick={() => setConfirmAction(null)}>
              Cancel
            </Btn>
            <Btn onClick={runConfirmed} disabled={confirmBusy} data-testid="workspace-confirm-btn">
              {confirmBusy ? "Working…" : "Confirm"}
            </Btn>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
