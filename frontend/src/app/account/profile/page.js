"use client";

import { useState } from "react";
import { CircleCheck, CircleX, KeyRound, UserRound } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/admin/kit";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { Button, Field, Input, PasswordInput, PhoneInput } from "@/components/ui";
import { cn, date, initials } from "@/lib/format";

export default function AccountProfile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || "" });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [pwErrors, setPwErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [changing, setChanging] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setErrors({});
    if (!form.phone) { setErrors({ phone: "Mobile number is required" }); return; }
    setSaving(true);
    try {
      const res = await api("/customer/me", { method: "PATCH", body: form });
      updateUser(res.data.user);
      toast.success(res.message);
    } catch (err) {
      setErrors(err.fields);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwErrors({});
    if (pw.newPassword !== pw.confirm) { setPwErrors({ confirm: "Passwords do not match" }); return; }
    setChanging(true);
    try {
      const res = await api("/customer/change-password", { method: "PATCH", body: { currentPassword: pw.currentPassword, newPassword: pw.newPassword } });
      updateUser(res.data.user, { accessToken: res.data.accessToken, refreshToken: res.data.refreshToken });
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
      toast.success("Password changed — other devices were signed out");
    } catch (err) {
      setPwErrors(err.fields);
      toast.error(err.message);
    } finally {
      setChanging(false);
    }
  };

  const matches = pw.confirm.length > 0 && pw.newPassword === pw.confirm;

  return (
    <>
      <PageHeader title="Profile & security" subtitle="Your details are used to pre-fill checkout." />

      <div className="admin-card mb-6 flex flex-wrap items-center gap-5 p-5">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-ink font-display text-2xl text-canvas">{initials(user.name)}</span>
        <div>
          <p className="font-display text-2xl">{user.name}</p>
          <p className="text-sm text-muted">{user.email} · Customer since {date(user.createdAt)}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={save} className="admin-card p-6" noValidate>
          <div className="flex items-center gap-3"><UserRound className="h-5 w-5 text-clay" /><h2 className="font-display text-2xl">Personal details</h2></div>
          <div className="mt-6 space-y-4">
            <Field label="Full name" error={errors.name}><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} maxLength={60} /></Field>
            <Field label="Mobile number" error={errors.phone}><PhoneInput value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} error={errors.phone} /></Field>
            <Field label="Email" hint="Your sign-in email can’t be changed here."><Input value={user.email} disabled className="opacity-60" /></Field>
          </div>
          <Button className="mt-6" loading={saving}>Save changes</Button>
        </form>

        <form onSubmit={changePassword} className="admin-card p-6" noValidate>
          <div className="flex items-center gap-3"><KeyRound className="h-5 w-5 text-clay" /><h2 className="font-display text-2xl">Change password</h2></div>
          <div className="mt-6 space-y-4">
            <Field label="Current password" error={pwErrors.currentPassword}><PasswordInput autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} error={pwErrors.currentPassword} /></Field>
            <Field label="New password" error={pwErrors.newPassword} hint="At least 8 characters with a letter and a number."><PasswordInput autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} error={pwErrors.newPassword} /></Field>
            <Field label="Confirm new password" error={pwErrors.confirm}><PasswordInput autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} error={pwErrors.confirm} /></Field>
            {pw.confirm && !pwErrors.confirm && (
              <p className={cn("-mt-2 flex items-center gap-1.5 text-xs font-semibold", matches ? "text-emerald-700" : "text-red-600")}>
                {matches ? <CircleCheck className="h-3.5 w-3.5" /> : <CircleX className="h-3.5 w-3.5" />}{matches ? "Passwords match" : "Passwords do not match yet"}
              </p>
            )}
          </div>
          <Button variant="outline" className="mt-6" loading={changing}>Update password</Button>
        </form>
      </div>
    </>
  );
}
