import React, { useEffect, useState } from "react";
import { api, errMsg } from "@/lib/api";
import { useApp } from "@/context/AppContext";
import { PageHeader, Btn, Badge, inputCls } from "@/components/common";
import { toast } from "sonner";
import * as I from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { connectGoogleWorkspace, getGoogleToken, getGoogleUserEmail, gmailListMessages } from "@/lib/googleWorkspace";

const DEFAULTS = {
  host: "imap.gmail.com",
  port: 993,
  user: "",
  password: "",
  ssl: true,
  folder: "INBOX",
  active: true,
  name: "My Personal ERP Mailbox",
  scope: "personal",
};

export default function Mailbox() {
  const { cid, user } = useApp();
  const [mailboxes, setMailboxes] = useState([]);
  const [emails, setEmails] = useState([]);
  const [edit, setEdit] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState(null);
  const [scopeTab, setScopeTab] = useState("all");

  const load = async () => {
    try {
      const [m, e] = await Promise.all([
        api.get(`/c/${cid}/mailboxes`),
        api.get(`/c/${cid}/inbox?limit=200`),
      ]);
      setMailboxes(m.data);
      setEmails(e.data);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  useEffect(() => { load(); }, [cid]);

  const openConnectPersonal = () => {
    setEdit({
      ...DEFAULTS,
      name: `${user?.name || "User"} Personal Mailbox`,
      user: user?.email || "",
      scope: "personal",
      user_id: user?.id,
      owner_email: user?.email,
    });
    setOpen(true);
  };

  const openConnectCompany = () => {
    setEdit({
      ...DEFAULTS,
      name: "Shared Procurement / Vendor Inbox",
      user: "",
      scope: "company",
      user_id: null,
    });
    setOpen(true);
  };

  const connectGoogleAccount = async () => {
    setBusy(true);
    try {
      const { user: gUser, email } = await connectGoogleWorkspace();
      const linkedEmail = gUser?.email || email || user?.email || "connected-user@gmail.com";
      await api.post(`/c/${cid}/mailboxes`, {
        name: `${user?.name || "My"} Gmail (${linkedEmail})`,
        host: "imap.gmail.com",
        port: 993,
        user: linkedEmail,
        ssl: true,
        folder: "INBOX",
        active: true,
        scope: "personal",
        provider: "gmail_oauth",
        user_id: user?.id,
        owner_email: user?.email,
      });
      toast.success(`Linked personal Gmail (${linkedEmail}) to your account`);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
    setBusy(false);
  };

  const save = async () => {
    if (!edit.host || !edit.user) return toast.error("Host and email/username are required");
    setBusy(true);
    try {
      await api.post(`/c/${cid}/mailboxes`, edit);
      toast.success(edit.scope === "personal" ? "Personal mailbox linked to your account" : "Company mailbox saved");
      setOpen(false);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
    setBusy(false);
  };

  const sync = async (m) => {
    setBusy(true);
    try {
      // If user has an active Google OAuth token and mailbox is gmail, also pull latest Gmail messages
      if (getGoogleToken() && m.host?.includes("gmail")) {
        try {
          await gmailListMessages(10);
        } catch {
          // fallback to backend sync
        }
      }
      const r = (await api.post(`/c/${cid}/mailboxes/${m.id}/sync?limit=50`)).data;
      toast.success(`Synced ${r.ingested} email(s) from ${m.user}`);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
    setBusy(false);
  };

  const remove = async (id) => {
    try {
      await api.delete(`/c/${cid}/mailboxes/${id}`);
      toast.success("Mailbox removed");
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const visibleMailboxes = mailboxes.filter((m) => {
    if (scopeTab === "personal") return m.scope === "personal" || m.user_id === user?.id;
    if (scopeTab === "company") return m.scope === "company" && !m.user_id;
    return true;
  });

  return (
    <div className="fade-up p-4 space-y-4" data-testid="mailbox-page">
      <PageHeader
        title="My & Vendor Mailboxes"
        subtitle={`Each user (${user?.name} · ${user?.role}) can connect a dedicated personal email linked to their account permissions, alongside shared vendor inboxes`}
        extra={
          <div className="flex flex-wrap gap-2">
            <Btn variant="outline" onClick={connectGoogleAccount} disabled={busy} data-testid="mailbox-oauth-btn">
              <I.MailCheck className="w-4 h-4 mr-1 text-red-600" />
              {getGoogleToken() ? `Gmail Connected (${getGoogleUserEmail() || "Active"})` : "Link Google / Gmail (OAuth)"}
            </Btn>
            <Btn variant="outline" onClick={openConnectCompany} data-testid="mailbox-add-company">
              <I.Building2 className="w-4 h-4 mr-1" />Add Shared Company Inbox
            </Btn>
            <Btn onClick={openConnectPersonal} data-testid="mailbox-add">
              <I.UserCheck className="w-4 h-4 mr-1" />Connect My Personal Email
            </Btn>
          </div>
        }
      />

      <div className="flex items-center gap-2 bg-white border rounded-lg p-2">
        {[
          ["all", `All Accessible Mailboxes (${mailboxes.length})`],
          ["personal", `My Linked Account Mailboxes (${mailboxes.filter((m) => m.scope === "personal" || m.user_id === user?.id).length})`],
          ["company", `Shared Company Inboxes (${mailboxes.filter((m) => m.scope === "company" && !m.user_id).length})`],
        ].map(([k, label]) => (
          <button
            key={k}
            onClick={() => setScopeTab(k)}
            className={`px-3 py-1.5 rounded text-[12px] font-medium ${scopeTab === k ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
            data-testid={`mailbox-tab-${k}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-[360px_1fr] gap-4">
        <div className="space-y-2.5">
          <div className="text-[12px] font-semibold text-slate-500">Connected Mailboxes</div>
          {visibleMailboxes.length === 0 ? (
            <div className="bg-white border rounded-lg p-6 text-center text-slate-500 text-[12px]">
              <I.Inbox className="w-6 h-6 mx-auto mb-1 text-slate-400" />
              No mailbox connected in this view. Click <b>Connect My Personal Email</b> to link your account email.
            </div>
          ) : (
            visibleMailboxes.map((m) => (
              <div key={m.id} className="bg-white border rounded-lg p-3 text-[12px] space-y-1.5" data-testid={`mailbox-row-${m.id}`}>
                <div className="flex items-center justify-between gap-2">
                  <b className="truncate">{m.name}</b>
                  <div className="flex items-center gap-1">
                    <Badge variant={m.scope === "personal" || m.user_id ? "info" : "default"}>
                      {m.scope === "personal" || m.user_id ? "Personal (User-Linked)" : "Company Shared"}
                    </Badge>
                    <Badge variant={m.status === "Error" ? "danger" : "ok"}>{m.status || "Active"}</Badge>
                  </div>
                </div>
                <div className="text-slate-700 font-mono text-[11px]">{m.user} ({m.host}:{m.port})</div>
                {m.owner_email && (
                  <div className="text-[11px] text-blue-700 flex items-center gap-1">
                    <I.ShieldCheck className="w-3.5 h-3.5" />Linked to user account: <b>{m.owner_email}</b>
                  </div>
                )}
                <div className="text-[11px] text-slate-500">
                  Last UID {m.last_uid || 0} · {m.active ? "Polling Active" : "Paused"}
                </div>
                {m.last_error && <div className="text-red-600 text-[11px]">{m.last_error}</div>}
                <div className="flex gap-1.5 pt-1">
                  <Btn size="sm" onClick={() => sync(m)} disabled={busy} data-testid={`mailbox-sync-${m.id}`}>
                    <I.RefreshCcw className="w-3.5 h-3.5 mr-1" />Sync Now
                  </Btn>
                  <Btn size="sm" variant="outline" onClick={() => { setEdit(m); setOpen(true); }} data-testid={`mailbox-edit-${m.id}`}>
                    Edit
                  </Btn>
                  <Btn size="sm" variant="outline" onClick={() => remove(m.id)} data-testid={`mailbox-del-${m.id}`}>
                    Remove
                  </Btn>
                </div>
              </div>
            ))
          )}
          <div className="text-[11px] text-slate-500 p-2.5 bg-slate-50 border rounded-lg">
            <I.Lightbulb className="w-3.5 h-3.5 inline mr-1 text-amber-500" />
            Each user can link a personal email address tied to their ERP login permissions, or connect via Google OAuth to send RFQ emails and receive vendor quotes directly.
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="text-[12px] font-semibold text-slate-500">Ingested Vendor & Project Emails ({emails.length})</div>
          </div>
          {emails.length === 0 ? (
            <div className="bg-white border rounded-lg p-10 text-center text-slate-500">
              <I.Mail className="w-8 h-8 mx-auto mb-2 text-slate-400" />No emails ingested yet
            </div>
          ) : (
            <ul className="space-y-2" data-testid="mailbox-timeline">
              {emails.map((e) => (
                <li
                  key={e.id}
                  className="bg-white border rounded-lg p-3 text-[13px] cursor-pointer hover:border-blue-300 transition"
                  onClick={async () => setSelected((await api.get(`/c/${cid}/inbox/${e.id}`)).data)}
                  data-testid={`inbox-item-${e.id}`}
                >
                  <div className="flex items-center gap-2">
                    <I.Mail className="w-4 h-4 text-slate-400" />
                    <b className="truncate">{e.subject || "(no subject)"}</b>
                    {e.rfq_number && <Badge variant="info">{e.rfq_number}</Badge>}
                    {e.vendor_name && <Badge>{e.vendor_name}</Badge>}
                  </div>
                  <div className="text-[12px] text-slate-600 truncate mt-1">From: {e.from}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{e.received_at?.slice(0, 19)?.replace("T", " ")}</div>
                  <div className="text-[12px] text-slate-700 mt-1 line-clamp-2">{e.preview}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>
              {edit?.scope === "personal" ? "Connect Personal Account Mailbox" : "Connect Shared Company Mailbox"}
            </DialogTitle>
          </DialogHeader>
          {edit && (
            <div className="space-y-3 text-[13px]">
              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2 rounded border text-[12px]">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="mb-scope"
                    checked={edit.scope !== "company"}
                    onChange={() => setEdit({ ...edit, scope: "personal", user_id: user?.id, owner_email: user?.email })}
                  />
                  <span>Personal ({user?.email})</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="mb-scope"
                    checked={edit.scope === "company"}
                    onChange={() => setEdit({ ...edit, scope: "company", user_id: null })}
                  />
                  <span>Shared Company</span>
                </label>
              </div>
              <label className="block">
                Mailbox Label
                <input
                  className={inputCls}
                  value={edit.name || ""}
                  onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                  data-testid="mailbox-name"
                />
              </label>
              <label className="block">
                IMAP / Mail Host
                <input
                  className={inputCls}
                  value={edit.host || ""}
                  onChange={(e) => setEdit({ ...edit, host: e.target.value })}
                  placeholder="imap.gmail.com"
                  data-testid="mailbox-host"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  Port
                  <input
                    type="number"
                    className={inputCls}
                    value={edit.port || 993}
                    onChange={(e) => setEdit({ ...edit, port: Number(e.target.value) })}
                  />
                </label>
                <label className="flex items-center gap-2 text-[12px] mt-6">
                  <input
                    type="checkbox"
                    checked={!!edit.ssl}
                    onChange={(e) => setEdit({ ...edit, ssl: e.target.checked })}
                  />
                  SSL / TLS
                </label>
              </div>
              <label className="block">
                Email Address / Username
                <input
                  className={inputCls}
                  value={edit.user || ""}
                  onChange={(e) => setEdit({ ...edit, user: e.target.value })}
                  placeholder="your.name@jkee.in"
                  data-testid="mailbox-user"
                />
              </label>
              <label className="block">
                App Password / SMTP Token
                <input
                  type="password"
                  className={inputCls}
                  value={edit.password || ""}
                  onChange={(e) => setEdit({ ...edit, password: e.target.value })}
                  placeholder={edit.id ? "Leave empty to keep existing" : "App password"}
                  data-testid="mailbox-pw"
                />
              </label>
              <label className="flex items-center gap-2 text-[12px]">
                <input
                  type="checkbox"
                  checked={!!edit.active}
                  onChange={(e) => setEdit({ ...edit, active: e.target.checked })}
                />
                Active (auto-syncs and sends RFQs from this account)
              </label>
            </div>
          )}
          <DialogFooter>
            <Btn variant="outline" onClick={() => setOpen(false)}>Cancel</Btn>
            <Btn onClick={save} disabled={busy} data-testid="mailbox-save">{busy ? "Saving…" : "Save Mailbox"}</Btn>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-2xl bg-white">
          <DialogHeader><DialogTitle className="truncate">{selected?.subject}</DialogTitle></DialogHeader>
          {selected && (
            <div className="text-[13px] space-y-2">
              <div className="text-[12px] text-slate-500">
                From {selected.from} · {selected.received_at?.slice(0, 19)?.replace("T", " ")}
              </div>
              <div className="flex flex-wrap gap-1">
                {selected.rfq_number && <Badge variant="info">{selected.rfq_number}</Badge>}
                {selected.vendor_name && <Badge>{selected.vendor_name}</Badge>}
                {selected.project_id && <Badge variant="ok">Matched Project</Badge>}
              </div>
              <pre className="whitespace-pre-wrap text-[12px] bg-slate-50 p-3 rounded max-h-[60vh] overflow-auto">
                {selected.body}
              </pre>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
