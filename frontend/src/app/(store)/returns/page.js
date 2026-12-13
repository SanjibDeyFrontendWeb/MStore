import Link from "next/link";
import PolicyPage from "@/components/store/PolicyPage";

export const metadata = { title: "Returns & Refunds" };

const sections = [
  {
    id: "window",
    title: "7-day return window",
    body: <p>You can return most unused items within <strong>7 days of delivery</strong>. Items must be in their original condition and packaging, with tags attached.</p>,
  },
  {
    id: "exceptions",
    title: "Items that can’t be returned",
    body: (
      <ul>
        <li>Opened beauty and skincare products, for hygiene reasons.</li>
        <li>Opened food and coffee products.</li>
        <li>Items marked as final sale.</li>
        <li>Products damaged through misuse after delivery.</li>
      </ul>
    ),
  },
  {
    id: "how-to",
    title: "How to start a return",
    body: (
      <ul>
        <li>Find the order in <Link href="/account/orders">My orders</Link> and note its order number.</li>
        <li>Send us a message through the <Link href="/contact">contact form</Link> with the order number and the item(s) you want to return.</li>
        <li>We will confirm within one business day and arrange a pickup or drop-off.</li>
      </ul>
    ),
  },
  {
    id: "cancel",
    title: "Cancelling instead",
    body: <p>If your order is still <strong>pending</strong>, you don&apos;t need a return — cancel it from the order page and the stock is released immediately. Processing orders can be cancelled by an administrator on request.</p>,
  },
  {
    id: "refunds",
    title: "Refunds",
    body: (
      <>
        <p>Once we receive and check the returned item, we issue a refund to the original payment method within <strong>5–7 business days</strong>. Returned stock is added back to inventory and recorded in the stock history.</p>
        <p>Delivery charges are refunded only if the item arrived damaged or was sent in error.</p>
      </>
    ),
  },
  {
    id: "exchanges",
    title: "Exchanges",
    body: <p>Want a different size or colour? Start a return and place a new order for the item you want — this way the replacement is reserved from live stock straight away.</p>,
  },
];

export default function ReturnsPage() {
  return (
    <PolicyPage
      eyebrow="Help"
      current="/returns"
      title="Returns &"
      italic="refunds."
      intro="Changed your mind? Here is how returns, refunds and exchanges work at MStore."
      updated="1 December 2026"
      sections={sections}
    />
  );
}
