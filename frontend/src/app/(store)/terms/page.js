import Link from "next/link";
import PolicyPage from "@/components/store/PolicyPage";

export const metadata = { title: "Terms & Conditions" };

const sections = [
  {
    id: "acceptance",
    title: "Acceptance of terms",
    body: <p>These terms govern your use of the MStore website and ordering system. By browsing the store, creating an account or placing an order, you agree to them. If you do not agree, please do not use the service.</p>,
  },
  {
    id: "accounts",
    title: "Accounts & approval",
    body: (
      <ul>
        <li>Staff accounts are created by request. A new account stays <strong>pending</strong> until an administrator approves it.</li>
        <li>You are responsible for keeping your password secret and for activity under your account.</li>
        <li>Administrators may block an account that is misused. A blocked account is signed out everywhere straight away.</li>
        <li>Roles (staff, admin, super admin) decide what you can see and do. Attempting to access areas outside your role is not permitted.</li>
      </ul>
    ),
  },
  {
    id: "orders",
    title: "Orders & stock",
    body: (
      <>
        <p>When you place an order, the requested quantity of every item is reserved from live stock at that moment. If any item does not have enough stock, the whole order is declined and nothing is reserved — you will be told which items are short.</p>
        <p>Prices are always taken from our system at the time of the order, not from the page in your browser. An order is confirmed once it appears in <Link href="/account/orders">your order history</Link>.</p>
      </>
    ),
  },
  {
    id: "pricing",
    title: "Pricing & payment",
    body: (
      <ul>
        <li>All prices are shown in Indian Rupees (₹) and include applicable taxes unless stated otherwise.</li>
        <li>A “compare at” price shows the regular price of an item that is on sale.</li>
        <li>We may correct pricing errors. If an order was placed at an incorrect price, we will contact you before processing it.</li>
      </ul>
    ),
  },
  {
    id: "cancellations",
    title: "Cancellations",
    body: <p>You can cancel an order yourself while it is <strong>pending</strong>. Cancelling returns all reserved stock to the shelf immediately. Once an order is processing, contact us and an administrator can help. See our <Link href="/returns">returns & refunds policy</Link> for completed orders.</p>,
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    body: (
      <ul>
        <li>Do not try to break, overload or bypass the security of the service.</li>
        <li>Do not use automated tools to place orders or scrape the catalogue without permission.</li>
        <li>Do not upload unlawful or misleading content in product listings or messages.</li>
      </ul>
    ),
  },
  {
    id: "liability",
    title: "Limitation of liability",
    body: <p>We work hard to keep the service available and accurate, but it is provided “as is”. To the extent permitted by law, MStore is not liable for indirect or consequential losses arising from use of the service.</p>,
  },
  {
    id: "law",
    title: "Governing law",
    body: <p>These terms are governed by the laws of India. Any dispute will be handled by the courts of Bengaluru, Karnataka.</p>,
  },
];

export default function TermsPage() {
  return (
    <PolicyPage
      current="/terms"
      title="Terms &"
      italic="conditions."
      intro="The ground rules for using MStore — accounts, orders, stock and pricing."
      updated="1 December 2026"
      sections={sections}
    />
  );
}
