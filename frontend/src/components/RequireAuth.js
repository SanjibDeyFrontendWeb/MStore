"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Spinner } from "@/components/ui";

/**
 * Client-side route guard (the API enforces the same rules).
 *  audience="team" (default) — staff / admin pages
 *     not logged in → /login?next=…   · shopper → their own /account   · wrong role → 403 screen
 *  audience="customer" — the shopper account area and checkout
 *     not logged in → /signin?next=…  · team account → explanation screen
 */
export default function RequireAuth({ children, roles, audience = "team" }) {
  const { user, ready } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const forCustomers = audience === "customer";
  const isCustomer = user?.role === "customer";

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace(`${forCustomers ? "/signin" : "/login"}?next=${encodeURIComponent(pathname)}`);
    else if (!forCustomers && isCustomer) router.replace(pathname.startsWith("/orders") ? "/account/orders" : "/account");
  }, [ready, user, router, pathname, forCustomers, isCustomer]);

  if (!ready || !user || (!forCustomers && isCustomer)) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <div className="flex items-center gap-3 text-sm text-muted"><Spinner className="h-5 w-5" /> Checking your session…</div>
      </div>
    );
  }

  if (forCustomers && !isCustomer) {
    return (
      <Blocked
        eyebrow="Customer area"
        title="This page is for customer accounts"
        text={<>You are signed in with a <b>{user.role}</b> team account. Sign out and use a customer account to shop online and track orders.</>}
        action={<Link href={["admin", "superadmin"].includes(user.role) ? "/admin" : "/orders"} className="btn-primary mt-8">Go to my team area</Link>}
      />
    );
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <Blocked
        eyebrow="Error 403 · Forbidden"
        title="This area is for administrators"
        text={<>You are signed in as <b>{user.role}</b>. Ask an administrator if you need elevated access.</>}
        action={<Link href="/" className="btn-primary mt-8">Back to the store</Link>}
      />
    );
  }

  return children;
}

function Blocked({ eyebrow, title, text, action }) {
  return (
    <div className="grid min-h-[70vh] place-items-center px-6 text-center">
      <div>
        <div className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-2xl bg-red-50 text-red-600"><ShieldAlert className="h-7 w-7" /></div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 font-display text-4xl">{title}</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-muted">{text}</p>
        {action}
      </div>
    </div>
  );
}
