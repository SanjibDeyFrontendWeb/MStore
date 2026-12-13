import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <p className="font-display text-[9rem] leading-none text-clay sm:text-[12rem]">404</p>
        <h1 className="mt-2 font-display text-4xl">This shelf is empty</h1>
        <p className="mx-auto mt-3 max-w-sm text-muted">The page you’re looking for has moved or never existed.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="btn-primary">Back home</Link>
          <Link href="/shop" className="btn-outline">Browse shop</Link>
        </div>
      </div>
    </div>
  );
}
