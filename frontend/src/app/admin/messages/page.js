"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Archive, Inbox, Mail, MailOpen, Reply, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useDebounced, useFetch } from "@/lib/useFetch";
import { IconButton, PageHeader, RowSkeleton, SearchInput, Segmented, TableShell } from "@/components/admin/kit";
import { Badge, ConfirmDialog, EmptyState, ErrorState, Modal, Pagination } from "@/components/ui";
import { cn, dateTime, initials } from "@/lib/format";

const TONE = { new: "clay", read: "neutral", archived: "dark" };

export default function MessagesPage() {
  const [tab, setTab] = useState("messages");
  return (
    <>
      <PageHeader
        title="Messages"
        subtitle="Contact-form enquiries and newsletter subscribers, submitted from the storefront."
        actions={
          <div className="inline-flex gap-1 rounded-xl bg-white p-1 shadow-sm">
            {[["messages", "Inbox", Inbox], ["subscribers", "Subscribers", Users]].map(([k, l, Icon]) => (
              <button key={k} onClick={() => setTab(k)} className={cn("relative flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors", tab === k ? "text-canvas" : "text-muted hover:text-ink")}>
                {tab === k && <motion.span layoutId="msg-tab" className="absolute inset-0 rounded-lg bg-ink" />}
                <Icon className="relative h-4 w-4" /><span className="relative">{l}</span>
              </button>
            ))}
          </div>
        }
      />
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3 }}>
          {tab === "messages" ? <MessagesTab /> : <SubscribersTab />}
        </motion.div>
      </AnimatePresence>
    </>
  );
}

function MessagesTab() {
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const q = useDebounced(search);
  const { data, loading, error, reload } = useFetch("/contact", { query: { status, search: q, page, limit: 10 } });

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setPage(1), [status, q]);

  const counts = data?.statusCounts ?? {};
  const allCount = Object.values(counts).reduce((a, b) => a + b, 0);

  const setMsgStatus = async (m, s, quiet) => {
    try {
      const res = await api(`/contact/${m._id}`, { method: "PATCH", body: { status: s } });
      if (!quiet) toast.success(res.message);
      setOpen((o) => (o && o._id === m._id ? res.data.message : o));
      reload();
    } catch (err) { toast.error(err.message); }
  };

  const openMessage = (m) => {
    setOpen(m);
    if (m.status === "new") setMsgStatus(m, "read", true);
  };

  const remove = async () => {
    setBusy(true);
    try {
      const res = await api(`/contact/${toDelete._id}`, { method: "DELETE" });
      toast.success(res.message);
      setToDelete(null);
      setOpen(null);
      reload();
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented options={["all", "new", "read", "archived"]} value={status} onChange={setStatus} counts={{ all: allCount, ...counts }} />
        <SearchInput value={search} onChange={setSearch} placeholder="Search name, email, subject…" className="lg:w-80" />
      </div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : (
        <div className="admin-card divide-y divide-ink/6 overflow-hidden">
          {loading && !data ? (
            Array.from({ length: 5 }).map((_, i) => <div key={i} className="flex gap-4 p-5"><div className="skeleton h-10 w-10 rounded-full" /><div className="flex-1 space-y-2"><div className="skeleton h-4 w-1/3" /><div className="skeleton h-3 w-2/3" /></div></div>)
          ) : data?.items?.length === 0 ? (
            <EmptyState icon={Inbox} title="No messages" text={status === "all" ? "Messages sent from the Contact page will appear here." : `No ${status} messages.`} />
          ) : (
            data?.items?.map((m, i) => (
              <motion.button key={m._id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                onClick={() => openMessage(m)}
                className={cn("group flex w-full items-start gap-4 p-5 text-left transition-colors hover:bg-canvas/70", m.status === "new" && "bg-clay-soft/30")}>
                <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full text-xs font-bold", m.status === "new" ? "bg-clay text-white" : "bg-ink/8 text-ink/70")}>{initials(m.name)}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className={cn("truncate text-sm", m.status === "new" ? "font-bold" : "font-semibold")}>{m.name}</p>
                    <span className="truncate text-xs text-muted">{m.email}</span>
                    <span className="ml-auto shrink-0 text-xs text-muted">{dateTime(m.createdAt)}</span>
                  </div>
                  <p className="mt-0.5 truncate text-sm font-medium">{m.subject}</p>
                  <p className="mt-0.5 truncate text-sm text-muted">{m.message}</p>
                </div>
                <Badge tone={TONE[m.status]} dot className="mt-1 hidden capitalize sm:inline-flex">{m.status}</Badge>
              </motion.button>
            ))
          )}
          {data?.pagination?.pages > 1 && <div className="px-4 py-4"><Pagination pagination={data.pagination} onChange={setPage} /></div>}
        </div>
      )}

      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.subject} subtitle={open && `From ${open.name} · ${dateTime(open.createdAt)}`} size="lg"
        footer={open && (
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <button onClick={() => setToDelete(open)} className="btn btn-danger btn-sm"><Trash2 className="h-4 w-4" /> Delete</button>
            <div className="flex flex-wrap gap-2">
              {open.status !== "archived"
                ? <button onClick={() => setMsgStatus(open, "archived")} className="btn btn-outline btn-sm"><Archive className="h-4 w-4" /> Archive</button>
                : <button onClick={() => setMsgStatus(open, "read")} className="btn btn-outline btn-sm"><MailOpen className="h-4 w-4" /> Move to inbox</button>}
              {open.status === "read" && <button onClick={() => setMsgStatus(open, "new")} className="btn btn-outline btn-sm"><Mail className="h-4 w-4" /> Mark unread</button>}
              <a href={`mailto:${open.email}?subject=${encodeURIComponent(`Re: ${open.subject}`)}`} className="btn btn-primary btn-sm"><Reply className="h-4 w-4" /> Reply by email</a>
            </div>
          </div>
        )}>
        {open && (
          <div>
            <div className="flex items-center gap-3 rounded-2xl bg-canvas p-4">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-ink text-sm font-bold text-canvas">{initials(open.name)}</span>
              <div className="min-w-0"><p className="font-semibold">{open.name}</p><p className="truncate text-sm text-muted">{open.email}</p></div>
              <Badge tone={TONE[open.status]} dot className="ml-auto capitalize">{open.status}</Badge>
            </div>
            <p className="mt-5 whitespace-pre-wrap leading-relaxed text-ink/80">{open.message}</p>
            {open.handledBy && <p className="mt-6 text-xs text-muted">Last handled by {open.handledBy.name} · {dateTime(open.updatedAt)}</p>}
          </div>
        )}
      </Modal>

      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} loading={busy}
        title="Delete this message?" text={`The message from ${toDelete?.name} will be permanently removed.`} />
    </>
  );
}

function SubscribersTab() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const q = useDebounced(search);
  const { data, loading, error, reload } = useFetch("/newsletter", { query: { search: q, page, limit: 10 } });

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setPage(1), [q]);

  const remove = async () => {
    setBusy(true);
    try {
      const res = await api(`/newsletter/${toDelete._id}`, { method: "DELETE" });
      toast.success(res.message);
      setToDelete(null);
      reload();
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted"><span className="font-display text-2xl text-ink">{data?.pagination?.total ?? "—"}</span> subscribers</p>
        <SearchInput value={search} onChange={setSearch} placeholder="Search email…" className="sm:w-72" />
      </div>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : (
        <TableShell footer={<Pagination pagination={data?.pagination} onChange={setPage} />}>
          <thead><tr><th className="table-head">Email</th><th className="table-head">Source</th><th className="table-head">Subscribed</th><th className="table-head text-right">Actions</th></tr></thead>
          <tbody>
            {loading && !data ? <RowSkeleton cols={4} rows={4} /> : data?.items?.length === 0 ? (
              <tr><td colSpan={4}><EmptyState icon={Users} title="No subscribers yet" text="Visitors who join the newsletter in the footer appear here." /></td></tr>
            ) : data?.items?.map((s) => (
              <tr key={s._id} className="border-t border-ink/5 transition-colors hover:bg-canvas/60">
                <td className="table-cell font-medium">{s.email}</td>
                <td className="table-cell"><Badge tone="neutral" className="capitalize">{s.source}</Badge></td>
                <td className="table-cell text-muted">{dateTime(s.createdAt)}</td>
                <td className="table-cell"><div className="flex justify-end"><IconButton icon={Trash2} label="Remove subscriber" tone="danger" onClick={() => setToDelete(s)} /></div></td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      )}
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} loading={busy}
        title="Remove subscriber?" text={`${toDelete?.email} will no longer receive the newsletter.`} confirmLabel="Remove" />
    </>
  );
}
