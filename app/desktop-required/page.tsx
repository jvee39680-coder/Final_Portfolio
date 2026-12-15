import Link from "next/link";

export default function DesktopRequiredPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#fafafa] px-5 text-[#171717]">
      <section
        className="w-full max-w-xl border border-[#171717]/20 bg-white p-8 shadow-[0_3px_14px_rgba(0,0,0,0.035)] sm:p-10"
        aria-labelledby="desktop-required-heading"
      >
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#666]">
          Desktop viewing recommended
        </p>
        <h1
          id="desktop-required-heading"
          className="mt-4 font-mono text-3xl font-black uppercase leading-tight sm:text-4xl"
        >
          Please view this project on a desktop
        </h1>
        <p className="mt-4 text-sm leading-6 text-[#444] sm:text-base">
          This project is not optimized for mobile or tablet screens. Open it on
          a desktop computer for the intended experience.
        </p>
        <Link
          href="/#projects"
          className="mt-7 inline-flex min-h-10 items-center border border-[#171717]/25 px-4 font-mono text-[11px] font-semibold uppercase tracking-[0.04em] hover:bg-[#171717] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111]"
        >
          Back to projects
        </Link>
      </section>
    </main>
  );
}
