 import { Link } from "react-router-dom";
import { ArrowLeft, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-background px-5 py-16">
      <div className="max-w-md text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary"><SearchX size={26}/></div>
        <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-accent">Page not found</p>
        <h1 className="mt-2 text-3xl font-bold text-primary">We can’t find that page.</h1>
        <p className="mt-3 text-sm leading-6 text-muted">The page may have moved or the address may be incorrect.</p>
        <Link to="/" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white"><ArrowLeft size={16}/>Back to home</Link>
      </div>
    </main>
  );
}
