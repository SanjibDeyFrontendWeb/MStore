"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { Button, Field, Input, PasswordInput } from "@/components/ui";

export default function LoginPage() {
  return <Suspense fallback={null}><Login /></Suspense>;
}

function Login() {
  const { login, user, ready } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // a signed-in shopper may still open this page to switch to a team account
    if (ready && user && user.role !== "customer") router.replace(next || (["admin", "superadmin"].includes(user.role) ? "/admin" : "/shop"));
  }, [ready, user, next, router]);

  const submit = async (e) => {
    e.preventDefault();
    setErrors({});
    setFormError("");
    setLoading(true);
    try {
      const res = await login(form.email, form.password);
      toast.success(res.message);
    } catch (err) {
      setErrors(err.fields);
      setFormError(err.message); // shows the API's own message (401 / 403 pending / blocked / 429)
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="w-full max-w-md">
      <p className="eyebrow">Welcome back</p>
      <h1 className="mt-3 font-display text-5xl leading-none sm:text-6xl">Sign <span className="italic text-clay">in</span></h1>
      <p className="mt-3 text-sm text-muted">Staff &amp; admin sign-in — use your approved team account.</p>

      <AnimatePresence>
        {formError && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div role="alert" className="mt-6 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {formError}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
        <Field label="Email" error={errors.email}>
          <Input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@store.com" error={errors.email} />
        </Field>
        <Field label="Password" error={errors.password}>
          <PasswordInput autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" error={errors.password} />
        </Field>
        <Button className="w-full !py-4" loading={loading}>Sign in <ArrowRight className="h-4 w-4" /></Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">New to the team? <Link href="/register" className="font-semibold text-ink link-underline">Request access</Link></p>
      <p className="mt-3 text-center text-sm text-muted">Shopping with us? <Link href="/signin" className="font-semibold text-ink link-underline">Customer sign in</Link></p>
    </motion.div>
  );
}
