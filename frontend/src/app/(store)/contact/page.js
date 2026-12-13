"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, ChevronRight, Clock, Mail, MapPin, Phone, Send } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Field, Input, Spinner, Textarea } from "@/components/ui";
import { Reveal } from "@/components/motion";

const SUBJECTS = ["Order question", "Returns & refunds", "Bulk / corporate order", "Account access", "Something else"];

export default function ContactPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", subject: SUBJECTS[0], message: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(null);
  const [apiError, setApiError] = useState("");

  const values = { ...form, name: form.name || user?.name || "", email: form.email || user?.email || "" };
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setApiError("");
    try {
      const res = await api("/contact", { method: "POST", body: values });
      setSent(res.message);
      setForm({ name: "", email: "", subject: SUBJECTS[0], message: "" });
    } catch (err) {
      setErrors(err.fields || {});
      setApiError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pt-36 sm:pt-44">
      <div className="container-x">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted">
          <Link href="/" className="hover:text-ink">Home</Link><ChevronRight className="h-3 w-3" /><span className="text-ink">Contact</span>
        </nav>

        <div className="mt-10 grid gap-14 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <p className="eyebrow">Get in touch</p>
            <h1 className="mt-4 font-display text-5xl leading-[0.98] tracking-tight sm:text-7xl">Let&apos;s <span className="italic text-clay">talk.</span></h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">Questions about an order, a bulk request or your account? Send us a note — a real person replies within one business day.</p>

            <div className="mt-10 space-y-3">
              {[
                [MapPin, "Visit the studio", "21 Linen Lane, Indiranagar, Bengaluru 560038"],
                [Phone, "Call us", "+91 80 4000 2026"],
                [Mail, "Email", "hello@mstore.dev"],
                [Clock, "Hours", "Mon–Sat, 10:00 am – 7:00 pm IST"],
              ].map(([Icon, a, b]) => (
                <div key={a} className="group flex items-center gap-4 rounded-2xl border border-ink/8 bg-paper p-4 transition hover:border-ink/20 hover:bg-white">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-clay-soft text-clay transition-transform group-hover:-rotate-6"><Icon className="h-5 w-5" /></span>
                  <div><p className="text-xs font-semibold uppercase tracking-widest text-muted">{a}</p><p className="font-medium">{b}</p></div>
                </div>
              ))}
            </div>

            <div className="mt-8 overflow-hidden rounded-3xl">
              <img src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80" alt="The MStore studio" className="h-56 w-full object-cover transition-transform duration-[1.4s] hover:scale-105" />
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="rounded-[32px] border border-ink/8 bg-white p-6 shadow-[0_30px_80px_-40px_rgba(20,19,17,0.25)] sm:p-10">
              <AnimatePresence mode="wait">
                {sent ? (
                  <motion.div key="sent" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="py-16 text-center">
                    <CheckCircle2 className="mx-auto h-14 w-14 text-moss" strokeWidth={1.4} />
                    <h2 className="mt-6 font-display text-4xl">Message sent</h2>
                    <p className="mx-auto mt-3 max-w-sm text-muted">{sent}</p>
                    <button onClick={() => setSent(null)} className="btn btn-outline mt-8">Send another message</button>
                  </motion.div>
                ) : (
                  <motion.form key="form" onSubmit={submit} noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-5">
                    <div>
                      <h2 className="font-display text-3xl">Send a message</h2>
                      <p className="mt-1 text-sm text-muted">All fields are required.</p>
                    </div>
                    {apiError && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{apiError}</p>}
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="Your name" error={errors.name}><Input value={values.name} onChange={set("name")} placeholder="Priya Sharma" error={!!errors.name} /></Field>
                      <Field label="Email" error={errors.email}><Input type="email" value={values.email} onChange={set("email")} placeholder="you@company.com" error={!!errors.email} /></Field>
                    </div>
                    <div>
                      <span className="field-label">Topic</span>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {SUBJECTS.map((s) => (
                          <button type="button" key={s} onClick={() => setForm((f) => ({ ...f, subject: s }))} className={`rounded-full border px-4 py-2 text-sm transition ${form.subject === s ? "border-ink bg-ink text-canvas" : "border-ink/12 hover:border-ink"}`}>{s}</button>
                        ))}
                      </div>
                      {errors.subject && <p className="field-error">{errors.subject}</p>}
                    </div>
                    <Field label="Message" error={errors.message}>
                      <Textarea rows={6} value={form.message} onChange={set("message")} placeholder="Tell us how we can help (at least 10 characters)…" error={!!errors.message} />
                    </Field>
                    <button disabled={busy} className="btn btn-clay w-full !py-4">{busy ? <Spinner /> : <><Send className="h-4 w-4" /> Send message</>}</button>
                    <p className="text-center text-xs text-muted">By sending this form you agree to our <Link href="/privacy-policy" className="underline">privacy policy</Link>.</p>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
