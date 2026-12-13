"use client";

import { useState } from "react";
import { toast } from "sonner";
import { KeyRound, UserRound } from "lucide-react";
import RequireAuth from "@/components/RequireAuth";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { Badge, Button, Field, Input, PasswordInput, PhoneInput, ROLE_TONE } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { date, initials } from "@/lib/format";

export default function ProfilePage() {
  return <RequireAuth><Profile /></RequireAuth>;
}

function Profile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || "" });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [errors, setErrors] = useState({});
  const [pwErrors, setPwErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [changing, setChanging] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const res = await api("/auth/me", { method: "PATCH", body: { name: form.name, phone: form.phone } });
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
    setChanging(true);
    setPwErrors({});
    try {
      const res = await api("/auth/change-password", { method: "PATCH", body: pw });
      updateUser(res.data.user, { accessToken: res.data.accessToken, refreshToken: res.data.refreshToken });
      setPw({ currentPassword: "", newPassword: "" });
      toast.success("Password changed — other sessions were signed out");
    } catch (err) {
      setPwErrors(err.fields);
      toast.error(err.message);
    } finally {
      setChanging(false);
    }
  };

  return (
    <div className="container-full max-w-5xl pt-36 sm:pt-44">
      <Reveal className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <div className="grid h-24 w-24 place-items-center rounded-full bg-ink font-display text-4xl text-canvas">{initials(user.name)}</div>
        <div>
          <p className="eyebrow">Your account</p>
          <h1 className="mt-2 font-display text-5xl">{user.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            <Badge tone={ROLE_TONE[user.role]} className="uppercase tracking-wider">{user.role}</Badge>
            <span>{user.email}</span><span>·</span><span>Member since {date(user.createdAt)}</span>
          </div>
        </div>
      </Reveal>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <Reveal>
          <form onSubmit={save} className="card h-full p-7">
            <div className="flex items-center gap-3"><UserRound className="h-5 w-5 text-clay" /><h2 className="font-display text-2xl">Profile details</h2></div>
            <div className="mt-6 space-y-4">
              <Field label="Full name" error={errors.name}><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} /></Field>
              <Field label="Phone" error={errors.phone}><PhoneInput value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} error={errors.phone} /></Field>
              <Field label="Email" hint="Contact an admin to change your email."><Input value={user.email} disabled className="opacity-60" /></Field>
            </div>
            <Button className="mt-6" loading={saving}>Save changes</Button>
          </form>
        </Reveal>
        <Reveal delay={0.1}>
          <form onSubmit={changePassword} className="card h-full p-7">
            <div className="flex items-center gap-3"><KeyRound className="h-5 w-5 text-clay" /><h2 className="font-display text-2xl">Change password</h2></div>
            <div className="mt-6 space-y-4">
              <Field label="Current password" error={pwErrors.currentPassword}><PasswordInput autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} error={pwErrors.currentPassword} /></Field>
              <Field label="New password" error={pwErrors.newPassword} hint="At least 8 characters with a letter and a number."><PasswordInput autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} error={pwErrors.newPassword} /></Field>
            </div>
            <Button variant="outline" className="mt-6" loading={changing}>Update password</Button>
          </form>
        </Reveal>
      </div>
    </div>
  );
}
