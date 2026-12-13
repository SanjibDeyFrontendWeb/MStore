import Link from "next/link";
import PolicyPage from "@/components/store/PolicyPage";

export const metadata = { title: "Privacy Policy" };

const sections = [
  {
    id: "overview",
    title: "Overview",
    body: (
      <>
        <p>This policy explains what information MStore collects when you use our website and ordering system, why we collect it, and the choices you have. We collect only what we need to run the store, process orders and keep accounts secure.</p>
        <p>By creating an account or placing an order you agree to the practices described here. If anything is unclear, <Link href="/contact">contact us</Link>.</p>
      </>
    ),
  },
  {
    id: "information-we-collect",
    title: "Information we collect",
    body: (
      <>
        <h3>Information you give us</h3>
        <ul>
          <li><strong>Account details</strong> — your name, work email address and password when you request a staff account.</li>
          <li><strong>Order details</strong> — the products, quantities, customer name and notes you enter when placing an order.</li>
          <li><strong>Messages</strong> — anything you send through the contact form, and your email if you join the newsletter.</li>
        </ul>
        <h3>Information collected automatically</h3>
        <ul>
          <li>Basic technical data such as IP address and browser type, used for security and rate limiting.</li>
          <li>The date and time of your last sign-in, shown to administrators for account management.</li>
        </ul>
      </>
    ),
  },
  {
    id: "how-we-use",
    title: "How we use your information",
    body: (
      <ul>
        <li>To create and approve your account and control what you can access.</li>
        <li>To process orders, reserve stock and keep an accurate order history.</li>
        <li>To reply to messages and send the newsletter you asked for.</li>
        <li>To protect the service — for example, by limiting repeated sign-in attempts.</li>
        <li>To produce anonymous, aggregated reports such as daily revenue and best-selling products.</li>
      </ul>
    ),
  },
  {
    id: "security",
    title: "How we protect it",
    body: (
      <>
        <p>Passwords are never stored in plain text — they are hashed with <strong>bcrypt</strong> before being saved. Sessions use short-lived signed tokens that are revoked when you sign out, change your password or when an administrator blocks the account.</p>
        <p>Access to administrative data is restricted by role, and every protected request is checked on the server, not only in the browser.</p>
      </>
    ),
  },
  {
    id: "sharing",
    title: "Sharing & retention",
    body: (
      <>
        <p>We do not sell or rent your personal information. We share it only with service providers that host our application and database, under agreements that require them to keep it confidential.</p>
        <p>Order records are kept for as long as needed for accounting. Accounts without orders can be deleted by an administrator on request.</p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies & local storage",
    body: (
      <>
        <p>MStore does not use advertising or tracking cookies. We use your browser&apos;s local storage for a few essential things:</p>
        <table>
          <thead><tr><th>Item</th><th>Purpose</th></tr></thead>
          <tbody>
            <tr><td>Session tokens</td><td>Keep you signed in between pages</td></tr>
            <tr><td>Cart</td><td>Remember items you added before checkout</td></tr>
            <tr><td>Recently viewed</td><td>Show products you looked at recently</td></tr>
          </tbody>
        </table>
        <p>Signing out removes your session tokens. You can clear the rest at any time in your browser settings.</p>
      </>
    ),
  },
  {
    id: "your-rights",
    title: "Your rights",
    body: (
      <ul>
        <li>See and update your name and password on your <Link href="/profile">profile</Link> page.</li>
        <li>Ask us for a copy of the personal data we hold about you.</li>
        <li>Ask us to correct or delete your data, subject to legal record-keeping requirements.</li>
        <li>Unsubscribe from the newsletter at any time.</li>
      </ul>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: <p>We may update this policy from time to time. When we make significant changes we will update the date at the top of this page and, where appropriate, let account holders know by email.</p>,
  },
];

export default function PrivacyPolicyPage() {
  return (
    <PolicyPage
      current="/privacy-policy"
      title="Privacy"
      italic="policy."
      intro="How MStore collects, uses and protects your information — in plain language."
      updated="1 December 2026"
      sections={sections}
    />
  );
}
