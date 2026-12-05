import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-24 text-center">
      <p className="text-xs uppercase tracking-[0.18em] text-accent">404</p>
      <h1 className="mt-3 text-4xl">We couldn&apos;t find that page.</h1>
      <Link href="/" className="mt-8 inline-block text-accent underline">Go to the home page</Link>
    </div>
  );
}
