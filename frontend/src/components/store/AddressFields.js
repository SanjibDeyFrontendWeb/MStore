"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, MapPin } from "lucide-react";
import { api } from "@/lib/api";
import { STATES, statesForPin } from "@/lib/india";
import { Field, Input, PhoneInput, Select, Spinner } from "@/components/ui";

export const EMPTY_ADDRESS = { fullName: "", phone: "", pincode: "", line1: "", line2: "", landmark: "", city: "", state: "" };

/** Client-side check (the server runs the same rules). Returns { field: message }. */
export function validateAddress(a) {
  const e = {};
  if (!a.fullName.trim() || a.fullName.trim().length < 2) e.fullName = "Enter the recipient’s full name";
  if (!/^\+91 [6-9]\d{9}$/.test(a.phone)) e.phone = "Enter a 10-digit mobile number";
  if (!/^[1-9]\d{5}$/.test(a.pincode)) e.pincode = "Enter a valid 6-digit PIN code";
  else if (!statesForPin(a.pincode).length) e.pincode = "This PIN code is not serviceable";
  if (a.line1.trim().length < 5) e.line1 = "Enter the house / flat number and street";
  if (a.city.trim().length < 2) e.city = "Enter the city";
  if (!a.state) e.state = "Select a state";
  else if (a.pincode.length === 6 && statesForPin(a.pincode).length && !statesForPin(a.pincode).includes(a.state)) {
    e.state = `PIN ${a.pincode} is in ${statesForPin(a.pincode).join(" / ")}`;
  }
  return e;
}

/** Trimmed copy for the API (optional fields left out when empty). */
export function cleanAddress(a) {
  const out = {};
  for (const [k, v] of Object.entries(a)) {
    const t = typeof v === "string" ? v.trim() : v;
    if (t) out[k] = t;
  }
  return out;
}

/**
 * Indian address form. Typing a 6-digit PIN fills the state at once (built-in PIN table)
 * and the city from India Post when the API has it. Both stay editable.
 */
export default function AddressFields({ value, onChange, errors = {}, idPrefix = "addr" }) {
  const [lookup, setLookup] = useState({ status: "idle" }); // idle | loading | done | error
  const auto = useRef({ city: false });
  const set = (patch) => onChange({ ...value, ...patch });

  useEffect(() => {
    const pin = value.pincode;
    if (!/^[1-9]\d{5}$/.test(pin)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLookup({ status: "idle" });
      return;
    }
    const states = statesForPin(pin);
    if (!states.length) {
      setLookup({ status: "error", message: "This PIN code is not serviceable" });
      return;
    }
    // instant: state from the PIN table
    if (!states.includes(value.state)) onChange({ ...value, state: states[0] });
    setLookup({ status: "loading", states });
    const ctrl = new AbortController();
    api(`/pincode/${pin}`, { signal: ctrl.signal })
      .then(({ data }) => {
        setLookup({ status: "done", ...data });
        onChange((cur) => {
          const next = { ...cur };
          if (data.state && data.states.includes(data.state) && (!data.states.includes(cur.state) || cur.state === data.states[0])) next.state = data.state;
          if (data.city && (!cur.city || auto.current.city)) { next.city = data.city; auto.current.city = true; }
          return next;
        });
      })
      .catch((err) => { if (err.name !== "AbortError") setLookup({ status: "done", states }); });
    return () => ctrl.abort();
    // only re-run when the PIN itself changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value.pincode]);

  const candidates = /^[1-9]\d{5}$/.test(value.pincode) ? statesForPin(value.pincode) : [];

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Full name" error={errors.fullName}>
        <Input id={`${idPrefix}-name`} value={value.fullName} onChange={(e) => set({ fullName: e.target.value })} placeholder="Recipient’s name" autoComplete="name" maxLength={80} error={errors.fullName} />
      </Field>
      <Field label="Mobile number" error={errors.phone}>
        <PhoneInput value={value.phone} onChange={(v) => set({ phone: v })} error={errors.phone} />
      </Field>

      <Field label="PIN code" error={errors.pincode || (lookup.status === "error" ? lookup.message : undefined)}>
        <div className="relative">
          <Input
            id={`${idPrefix}-pin`} value={value.pincode} inputMode="numeric" autoComplete="postal-code" placeholder="6-digit PIN" maxLength={6}
            onChange={(e) => set({ pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })}
            error={errors.pincode || lookup.status === "error"} className="pr-10"
          />
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted">
            {lookup.status === "loading" ? <Spinner className="h-4 w-4" /> : lookup.status === "done" ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <MapPin className="h-4 w-4" />}
          </span>
        </div>
      </Field>
      <div className="flex items-end pb-3 text-xs text-muted">
        {lookup.status === "done" ? (
          <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-clay" />{[lookup.area, lookup.city, lookup.state || lookup.states?.[0]].filter(Boolean).join(", ")}</span>
        ) : "City and state fill in from your PIN code."}
      </div>

      <Field label="Flat, house no., building, street" error={errors.line1} className="sm:col-span-2">
        <Input id={`${idPrefix}-line1`} value={value.line1} onChange={(e) => set({ line1: e.target.value })} placeholder="e.g. Flat 402, Sea Breeze Apartments, Carter Road" autoComplete="address-line1" maxLength={120} error={errors.line1} />
      </Field>
      <Field label="Area, locality (optional)" error={errors.line2}>
        <Input value={value.line2} onChange={(e) => set({ line2: e.target.value })} placeholder="e.g. Bandra West" autoComplete="address-line2" maxLength={120} />
      </Field>
      <Field label="Landmark (optional)" error={errors.landmark}>
        <Input value={value.landmark} onChange={(e) => set({ landmark: e.target.value })} placeholder="e.g. Near City Mall" maxLength={80} />
      </Field>
      <Field label="City / district" error={errors.city}>
        <Input value={value.city} onChange={(e) => { auto.current.city = false; set({ city: e.target.value }); }} placeholder="City" autoComplete="address-level2" maxLength={60} error={errors.city} />
      </Field>
      <Field label="State" error={errors.state} hint={candidates.length > 1 ? `This PIN covers ${candidates.join(" and ")}` : undefined}>
        <Select value={value.state} onChange={(e) => set({ state: e.target.value })} error={errors.state} autoComplete="address-level1">
          <option value="">Select state</option>
          {(candidates.length ? candidates : STATES).map((s) => <option key={s} value={s}>{s}</option>)}
          {candidates.length > 0 && <option disabled>──────────</option>}
          {candidates.length > 0 && STATES.filter((s) => !candidates.includes(s)).map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      </Field>
    </div>
  );
}
