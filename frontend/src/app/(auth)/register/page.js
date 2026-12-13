"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowRight, Check, CircleCheck, CircleX, Hourglass } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button, Field, Input, PasswordInput, PhoneInput } from "@/components/ui";
import { cn } from "@/lib/format";

export default function RegisterPage() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(null);

  const rules = [
    ["8+ characters", form.password.length >= 8],
    ["A letter", /[A-Za-z]/.test(form.password)],
    ["A number", /\d/.test(form.password)],
  ];

  const matches = form.confirmPassword.length > 0 && form.password === form.confirmPassword;
  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value });
    if (errors?.[key]) setErrors({ ...errors, [key]: undefined }); // clear a field's error as soon as it's edited
  };

  const submit = async (e) => {
    e.preventDefault();
    setErrors({});
    setFormError("");
    if (!form.confirmPassword) { setErrors({ confirmPassword: "Please confirm your password" }); return; }
    if (form.password !== form.confirmPassword) { setErrors({ confirmPassword: "Passwords do not match" }); return; }
    setLoading(true);
    try {
      const body = { name: form.name, email: form.email, password: form.password, confirmPassword: form.confirmPassword, ...(form.phone.trim() && { phone: form.phone.trim() }) };
      const res = await register(body);
      setDone(res.message);
    } catch (err) {
      setErrors(err.fields);
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md text-center">
        <motion.div initial={{ rotate: -20, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", delay: 0.1 }} className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-amber-100 text-amber-700">
          <Hourglass className="h-9 w-9" />
        </motion.div>
        <h1 className="mt-8 font-display text-5xl">Request <span className="italic text-clay">received</span></h1>
        <p className="mt-4 text-muted">{done}</p>
        <div className="mt-8 rounded-2xl bg-sand/70 p-5 text-left text-sm">
          <p className="font-semibold">What happens next?</p>
          <ol className="mt-3 space-y-2 text-ink/75">
            <li>1. The super admin reviews your request in the Team panel.</li>
            <li>2. Once approved, sign in with the email and password you chose.</li>
            <li>3. Browse the catalogue and start placing orders.</li>
          </ol>
        </div>
        <Link href="/login" className="btn-primary mt-8">Go to sign in <ArrowRight className="h-4 w-4" /></Link>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="w-full max-w-md">
      <p className="eyebrow">Join the team</p>
      <h1 className="mt-3 font-display text-5xl leading-none sm:text-6xl">Request <span className="italic text-clay">access</span></h1>
      <p className="mt-3 text-sm text-muted">New staff accounts need the super admin’s approval before first sign-in.</p>

      <AnimatePresence>
        {formError && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div role="alert" className="mt-6 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {formError}</div>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        <Field label="Full name" error={errors.name}><Input value={form.name} onChange={set("name")} placeholder="Priya Sharma" autoComplete="name" error={errors.name} /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Email" error={errors.email}><Input type="email" value={form.email} onChange={set("email")} placeholder="you@store.com" autoComplete="email" error={errors.email} /></Field>
          <Field label="Phone (optional)" error={errors.phone}><PhoneInput value={form.phone} onChange={(v) => set("phone")({ target: { value: v } })} error={errors.phone} /></Field>
        </div>
        <Field label="Password" error={errors.password}>
          <PasswordInput value={form.password} onChange={set("password")} placeholder="Create a password" autoComplete="new-password" error={errors.password} />
        </Field>
        <div className="-mt-3 flex flex-wrap gap-2">
          {rules.map(([label, ok]) => (
            <span key={label} className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors", ok ? "bg-emerald-50 text-emerald-700" : "bg-ink/5 text-muted")}>
              <Check className={cn("h-3 w-3 transition-transform", ok ? "scale-100" : "scale-0")} /> {label}
            </span>
          ))}
        </div>
        <Field label="Confirm password" error={errors.confirmPassword}>
          <PasswordInput value={form.confirmPassword} onChange={set("confirmPassword")} placeholder="Re-enter your password" autoComplete="new-password" error={errors.confirmPassword} />
        </Field>
        {form.confirmPassword && !errors.confirmPassword && (
          <p className={cn("-mt-3 flex items-center gap-1.5 text-xs font-semibold", matches ? "text-emerald-700" : "text-red-600")}>
            {matches ? <CircleCheck className="h-3.5 w-3.5" /> : <CircleX className="h-3.5 w-3.5" />}
            {matches ? "Passwords match" : "Passwords do not match yet"}
          </p>
        )}
        <Button className="w-full !py-4" loading={loading}>Create account <ArrowRight className="h-4 w-4" /></Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">Already approved? <Link href="/login" className="font-semibold text-ink link-underline">Sign in</Link></p>
    </motion.div>
  );
}
