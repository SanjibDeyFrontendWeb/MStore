"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Ban, CheckCircle2, Pencil, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useDebounced, useFetch } from "@/lib/useFetch";
import { useAuth } from "@/context/AuthContext";
import { IconButton, PageHeader, RowSkeleton, SearchInput, Segmented, TableShell } from "@/components/admin/kit";
import { Badge, Button, ConfirmDialog, EmptyState, ErrorState, Field, Input, Modal, PasswordInput, PhoneInput, Pagination, ROLE_TONE, Select, StatusBadge, USER_TONE } from "@/components/ui";
import { date, dateTime, initials, money } from "@/lib/format";

export default function UsersAdminPage() {
  return <Suspense fallback={null}><UsersAdmin /></Suspense>;
}

function UsersAdmin() {
  const params = useSearchParams();
  const { user: me, isSuperAdmin } = useAuth();
  const [status, setStatus] = useState(params.get("status") || "all");
  const [role, setRole] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // null | {} | user
  const [viewing, setViewing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(null);
  const q = useDebounced(search);

  const { data, loading, error, reload, setData } = useFetch("/users", { query: { status, role, search: q, page, limit: 10 } });
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setPage(1), [status, role, q]);

  /** Mirrors the API's permission matrix so the UI never offers an action the server would reject. */
  const canManage = (u) => u._id !== me._id && u.role !== "superadmin" && (isSuperAdmin || u.role === "staff");

  const setUserStatus = async (u, next) => {
    setBusy(u._id + next);
    try {
      const res = await api(`/users/${u._id}/status`, { method: "PATCH", body: { status: next } });
      toast.success(res.message);
      if (status !== "all") reload();
      else setData((d) => ({ ...d, items: d.items.map((x) => (x._id === u._id ? res.data.user : x)) }));
    } catch (err) { toast.error(err.message); }
    finally { setBusy(null); }
  };

  const remove = async () => {
    setBusy("delete");
    try {
      const res = await api(`/users/${toDelete._id}`, { method: "DELETE" });
      toast.success(res.message);
      setToDelete(null);
      reload();
    } catch (err) { toast.error(err.message); }
    finally { setBusy(null); }
  };

  const counts = data?.statusCounts ?? {};
  const allCount = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHeader title="Team & Access" subtitle={isSuperAdmin ? "Approve or block staff, and manage administrator accounts." : "Add, edit and block staff accounts. New accounts are approved by the super admin."}
        actions={<button onClick={() => setEditing({})} className="btn-primary btn-sm"><UserPlus className="h-4 w-4" /> Add {isSuperAdmin ? "member" : "staff"}</button>} />

      {counts.pending > 0 && status !== "pending" && (
        <button onClick={() => setStatus("pending")} className="mb-5 flex w-full items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left text-sm text-amber-900 transition hover:shadow-md">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-amber-400 font-bold text-ink">{counts.pending}</span>
          <span><b>{counts.pending} account{counts.pending > 1 ? "s" : ""} waiting for approval.</b> {isSuperAdmin ? "New staff can’t sign in until you approve them. Review now →" : "Only the super admin can approve them. View →"}</span>
        </button>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={search} onChange={setSearch} placeholder="Search name, email, phone…" className="min-w-[240px] flex-1" />
        <Segmented options={["all", "pending", "approved", "blocked"]} value={status} onChange={setStatus} counts={{ all: allCount, ...counts }} />
        <Select value={role} onChange={(e) => setRole(e.target.value)} className="!w-auto !rounded-xl !bg-white !py-2.5 text-sm">
          <option value="all">All roles</option><option value="staff">Staff</option><option value="admin">Admin</option><option value="superadmin">Super admin</option>
        </Select>
      </div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : (
        <TableShell footer={<Pagination pagination={data?.pagination} onChange={setPage} />}>
          <thead className="bg-paper"><tr><th className="table-head">Member</th><th className="table-head">Role</th><th className="table-head">Status</th><th className="table-head">Joined</th><th className="table-head">Last login</th><th className="table-head text-right">Actions</th></tr></thead>
          <tbody>
            {loading ? <RowSkeleton cols={6} /> : !data.items.length ? (
              <tr><td colSpan={6}><EmptyState icon={Users} title="No one here" text="No accounts match these filters." /></td></tr>
            ) : data.items.map((u) => {
              const manageable = canManage(u);
              return (
                <tr key={u._id} className={`group border-t border-ink/5 transition-colors hover:bg-paper ${u.status === "pending" ? "bg-amber-50/40" : ""}`}>
                  <td className="table-cell">
                    <button onClick={() => setViewing(u)} className="flex items-center gap-3 text-left">
                      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-xs font-bold ${u.role === "staff" ? "bg-sand text-ink" : "bg-ink text-canvas"}`}>{initials(u.name)}</span>
                      <span className="min-w-0"><span className="block truncate font-semibold group-hover:text-clay">{u.name}{u._id === me._id && <span className="ml-1.5 text-xs text-muted">(you)</span>}</span><span className="block truncate text-xs text-muted">{u.email}</span></span>
                    </button>
                  </td>
                  <td className="table-cell"><Badge tone={ROLE_TONE[u.role]} className="uppercase tracking-wider">{u.role}</Badge></td>
                  <td className="table-cell"><StatusBadge status={u.status} map={USER_TONE} /></td>
                  <td className="table-cell text-xs text-muted">{date(u.createdAt)}</td>
                  <td className="table-cell text-xs text-muted">{u.lastLoginAt ? dateTime(u.lastLoginAt) : "Never"}</td>
                  <td className="table-cell">
                    <div className="flex items-center justify-end gap-1">
                      {manageable ? (
                        <>
                          {isSuperAdmin && u.status !== "approved" && (
                            <Button size="sm" variant="clay" className="!px-3 !py-1.5" loading={busy === u._id + "approved"} onClick={() => setUserStatus(u, "approved")}><CheckCircle2 className="h-3.5 w-3.5" /> Approve</Button>
                          )}
                          {u.status !== "blocked" && <IconButton icon={Ban} label="Block" tone="danger" onClick={() => setUserStatus(u, "blocked")} disabled={!!busy} />}
                          <IconButton icon={Pencil} label="Edit" onClick={() => setEditing(u)} />
                          <IconButton icon={Trash2} label="Delete" tone="danger" onClick={() => setToDelete(u)} />
                        </>
                      ) : (
                        <span className="flex items-center gap-1 text-[11px] text-muted"><ShieldCheck className="h-3.5 w-3.5" /> Protected</span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </TableShell>
      )}

      {editing && <UserForm key={editing._id ?? "new"} user={editing._id ? editing : null} isSuperAdmin={isSuperAdmin} onClose={() => setEditing(null)} onSaved={reload} />}
      {viewing && <UserDrawer id={viewing._id} onClose={() => setViewing(null)} />}
      <ConfirmDialog open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} loading={busy === "delete"} title="Delete account?"
        text={<>Delete <b>{toDelete?.name}</b>? Accounts that already placed orders can’t be deleted (the API returns 409) — block them instead so order history stays intact.</>} />
    </>
  );
}

function UserForm({ user, isSuperAdmin, onClose, onSaved }) {
  const [form, setForm] = useState({ name: user?.name ?? "", email: user?.email ?? "", phone: user?.phone ?? "", password: "", role: user?.role ?? "staff", status: user?.status ?? (isSuperAdmin ? "approved" : "pending") });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const base = { name: form.name, ...(form.phone.trim() && { phone: form.phone.trim() }), status: form.status, ...(isSuperAdmin && { role: form.role }) };
      const res = user
        ? await api(`/users/${user._id}`, { method: "PATCH", body: base })
        : await api("/users", { method: "POST", body: { ...base, email: form.email, password: form.password } });
      toast.success(res.message);
      onSaved();
      onClose();
    } catch (err) {
      setErrors(err.fields);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={user ? `Edit ${user.name}` : "Add team member"} subtitle={user ? user.email : isSuperAdmin ? "Accounts you create are approved immediately." : "New accounts wait for the super admin’s approval."}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button form="user-form" loading={saving}>{user ? "Save" : "Create account"}</Button></>}>
      <form id="user-form" onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Full name *" error={errors.name}><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} /></Field>
        {!user && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Email *" error={errors.email}><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} /></Field>
            <Field label="Temporary password *" error={errors.password} hint="8+ chars, letter & number"><PasswordInput value={form.password} autoComplete="new-password" onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} /></Field>
          </div>
        )}
        <Field label="Phone" error={errors.phone}><PhoneInput value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} error={errors.phone} /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Role" hint={isSuperAdmin ? undefined : "Only the super admin can create admins"} error={errors.role}>
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} disabled={!isSuperAdmin}>
              <option value="staff">Staff</option><option value="admin">Admin</option>
            </Select>
          </Field>
          <Field label="Status" hint={isSuperAdmin ? undefined : "Only the super admin can approve accounts"} error={errors.status}>
            <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {(isSuperAdmin || user?.status === "approved") && <option value="approved">Approved</option>}<option value="pending">Pending</option><option value="blocked">Blocked</option>
            </Select>
          </Field>
        </div>
      </form>
    </Modal>
  );
}

function UserDrawer({ id, onClose }) {
  const { data, loading, error } = useFetch(`/users/${id}`);
  return (
    <Modal open onClose={onClose} title={data?.user?.name ?? "Member"} subtitle={data?.user?.email}>
      {error ? <ErrorState message={error.message} /> : loading ? <div className="skeleton h-60" /> : (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2"><Badge tone={ROLE_TONE[data.user.role]} className="uppercase">{data.user.role}</Badge><StatusBadge status={data.user.status} map={USER_TONE} /></div>
          <div className="grid grid-cols-3 gap-3">
            {[["Orders", data.stats.orders], ["Units", data.stats.units], ["Value", money(data.stats.spent)]].map(([l, v]) => (
              <div key={l} className="rounded-2xl bg-sand/60 p-4"><p className="text-xs text-muted">{l}</p><p className="mt-1 font-display text-2xl">{v}</p></div>
            ))}
          </div>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Phone</dt><dd>{data.user.phone || "—"}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Joined</dt><dd>{date(data.user.createdAt)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Approved by</dt><dd>{data.user.approvedBy?.name ?? "—"}{data.user.approvedAt ? ` · ${date(data.user.approvedAt)}` : ""}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Last login</dt><dd>{data.user.lastLoginAt ? dateTime(data.user.lastLoginAt) : "Never"}</dd></div>
          </dl>
          <div>
            <p className="field-label">Recent orders</p>
            <ul className="divide-y divide-ink/6 rounded-2xl border border-ink/8">
              {data.recentOrders.map((o) => (
                <li key={o._id} className="flex items-center justify-between p-3 text-sm"><span className="font-medium">{o.orderNumber}</span><span className="flex items-center gap-3"><StatusBadge status={o.status} /><b>{money(o.total)}</b></span></li>
              ))}
              {!data.recentOrders.length && <li className="p-4 text-center text-sm text-muted">No orders yet</li>}
            </ul>
          </div>
        </div>
      )}
    </Modal>
  );
}
