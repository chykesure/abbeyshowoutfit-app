import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ink-950 px-4 text-center">
      <p className="font-serif text-7xl font-black text-gold-500/40 sm:text-8xl">404</p>
      <h1 className="mt-4 font-serif text-3xl font-black text-ivory sm:text-4xl">
        This page slipped <span className="gold-text">off the mannequin</span>
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-white/50">
        The page you are looking for was moved, renamed, or never made it off the cutting table.
        Everything worth finding is one stitch away below.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-gold px-6 py-3">Back To Home</Link>
        <Link href="/shop" className="btn-ghost px-6 py-3">Shop The Collection</Link>
        <Link href="/track" className="btn-ghost px-6 py-3">Track An Order</Link>
      </div>
    </div>
  );
}
