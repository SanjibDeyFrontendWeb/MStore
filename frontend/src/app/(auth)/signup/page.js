"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowRight, Check, CircleCheck, CircleX } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { Button, Field, Input, PasswordInput, PhoneInput } from "@/components/ui";
import { cn, safeNext } from "@/lib/format";

/** Shopper sign-up: active straight away (no approval) and signed in on success. */
export default function SignUpPage() {
  return <Suspense fallback={null}><SignUp /></Suspense>;
}

function SignUp() {
  const { customerRegister, user, ready } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ready && user?.role === "customer") router.replace(next);
  }, [ready, user, next, router]);

  const rules = [
    ["8+ characters", form.password.length >= 8],
    ["A letter", /[A-Za-z]/.test(form.password)],
    ["A number", /\d/.test(form.password)],
  ];
  const matches = form.confirmPassword.length > 0 && form.password === form.confirmPassword;
  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors?.[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setErrors({});
    setFormError("");
    const local = {};
    if (!form.phone) local.phone = "Mobile number is required";
    if (!form.confirmPassword) local.confirmPassword = "Please confirm your password";
    else if (form.password !== form.confirmPassword) local.confirmPassword = "Passwords do not match";
    if (Object.keys(local).length) { setErrors(local); return; }
    setLoading(true);
    try {
      const res = await customerRegister(form);
      toast.success(res.message);
    } catch (err) {
      setErrors(err.fields);
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="w-full max-w-md">
      <p className="eyebrow">New here</p>
      <h1 className="mt-3 font-display text-5xl leading-none sm:text-6xl">Create an <span className="italic text-clay">account</span></h1>
      <p className="mt-3 text-sm text-muted">Shop, track every order and keep your invoices in one place.</p>

      <AnimatePresence>
        {formError && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div role="alert" className="mt-6 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {formError}</div>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        <Field label="Full name" error={errors.name}><Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Aarav Shah" autoComplete="name" error={errors.name} /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Email" error={errors.email}><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" autoComplete="email" error={errors.email} /></Field>
          <Field label="Mobile number" error={errors.phone}><PhoneInput value={form.phone} onChange={(v) => set("phone", v)} error={errors.phone} /></Field>
        </div>
        <Field label="Password" error={errors.password}>
          <PasswordInput value={form.password} onChange={(e) => set("password", e.target.value)} placeholder="Create a password" autoComplete="new-password" error={errors.password} />
        </Field>
        <div className="-mt-3 flex flex-wrap gap-2">
          {rules.map(([label, ok]) => (
            <span key={label} className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors", ok ? "bg-emerald-50 text-emerald-700" : "bg-ink/5 text-muted")}>
              <Check className={cn("h-3 w-3 transition-transform", ok ? "scale-100" : "scale-0")} /> {label}
            </span>
          ))}
        </div>
        <Field label="Confirm password" error={errors.confirmPassword}>
          <PasswordInput value={form.confirmPassword} onChange={(e) => set("confirmPassword", e.target.value)} placeholder="Re-enter your password" autoComplete="new-password" error={errors.confirmPassword} />
        </Field>
        {form.confirmPassword && !errors.confirmPassword && (
          <p className={cn("-mt-3 flex items-center gap-1.5 text-xs font-semibold", matches ? "text-emerald-700" : "text-red-600")}>
            {matches ? <CircleCheck className="h-3.5 w-3.5" /> : <CircleX className="h-3.5 w-3.5" />}
            {matches ? "Passwords match" : "Passwords do not match yet"}
          </p>
        )}
        <Button className="w-full !py-4" loading={loading}>Create account <ArrowRight className="h-4 w-4" /></Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">Already have an account? <Link href={`/signin${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-ink link-underline">Sign in</Link></p>
    </motion.div>
  );
}
