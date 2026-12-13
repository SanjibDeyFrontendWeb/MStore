import Link from "next/link";
import PolicyPage from "@/components/store/PolicyPage";

export const metadata = { title: "Shipping Policy" };

const sections = [
  {
    id: "processing",
    title: "Order processing",
    body: (
      <>
        <p>Every order moves through three stages, which you can follow on the order page:</p>
        <ul>
          <li><strong>Pending</strong> — the order is placed and stock is reserved. You can still cancel.</li>
          <li><strong>Processing</strong> — our team is picking and packing your items.</li>
          <li><strong>Completed</strong> — the order has been dispatched or handed over.</li>
        </ul>
        <p>Orders placed before 2 pm (Monday–Saturday) are usually processed the same day; all orders are dispatched within 24 hours of processing.</p>
      </>
    ),
  },
  {
    id: "delivery-times",
    title: "Delivery times",
    body: (
      <table>
        <thead><tr><th>Destination</th><th>Estimated time</th></tr></thead>
        <tbody>
          <tr><td>Bengaluru (same city)</td><td>1–2 business days</td></tr>
          <tr><td>Metro cities</td><td>2–4 business days</td></tr>
          <tr><td>Rest of India</td><td>4–7 business days</td></tr>
          <tr><td>Remote / North-East regions</td><td>7–10 business days</td></tr>
        </tbody>
      </table>
    ),
  },
  {
    id: "charges",
    title: "Shipping charges",
    body: (
      <ul>
        <li><strong>Free delivery</strong> on orders of ₹2,999 or more.</li>
        <li>A flat ₹99 delivery charge applies to smaller orders.</li>
        <li>Large furniture items (sofas, rugs) may need a scheduled delivery slot — we will call you to arrange it.</li>
      </ul>
    ),
  },
  {
    id: "tracking",
    title: "Tracking your order",
    body: <p>Signed-in users can see every order and its full status timeline under <Link href="/account/orders">My orders</Link>. Each change of status is recorded with the date and time it happened.</p>,
  },
  {
    id: "issues",
    title: "Damaged or missing items",
    body: <p>If a parcel arrives damaged or something is missing, please <Link href="/contact">contact us</Link> within 48 hours with your order number and a photo. We will arrange a replacement or refund as described in our <Link href="/returns">returns policy</Link>.</p>,
  },
];

export default function ShippingPolicyPage() {
  return (
    <PolicyPage
      eyebrow="Help"
      current="/shipping-policy"
      title="Shipping"
      italic="policy."
      intro="How we process, pack and deliver your orders — and what it costs."
      updated="1 December 2026"
      sections={sections}
    />
  );
}
