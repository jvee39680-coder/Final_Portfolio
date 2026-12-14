"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import CertificateReveal from "./animations/CertificateReveal";
import RandomLetterSwap from "./animations/RandomLetterSwap";
import ScrollHighlightParagraph from "./animations/ScrollHighlightParagraph";

const credentials = [
  {
    title: "Front-End Developer",
    provider: "LearnQuest / Coursera",
    date: "September 2026",
    image: "/assets/My%20SD%20Certificates/Front-End%20Badge.jpeg",
    imageAlt: "Front-End Developer specialization certificate from LearnQuest",
  },
  {
    title: "HTML - Front-End Developer",
    provider: "LearnQuest / Coursera",
    date: "September 2026",
    image: "/assets/My%20SD%20Certificates/FrontEnd%20Html.jpeg",
    imageAlt: "HTML - Front-End Developer course certificate from LearnQuest",
  },
  {
    title: "Introduction to Front-End Development",
    provider: "Meta / Coursera",
    date: "September 2026",
    image: "/assets/My%20SD%20Certificates/IntroToFrontEnd.jpeg",
    imageAlt: "Introduction to Front-End Development certificate from Meta",
  },
  {
    title: "Introduction to Software Engineering",
    provider: "IBM / Coursera",
    date: "August 2026",
    image: "/assets/My%20SD%20Certificates/IntroductionToSD.jpeg",
    imageAlt: "Introduction to Software Engineering certificate from IBM",
  },
  {
    title: "Introduction to Network Automation",
    provider: "Cisco / Coursera",
    date: "December 2026",
    image: "/assets/My%20SD%20Certificates/IntroToNetwork%20Automation.jpeg",
    imageAlt: "Introduction to Network Automation certificate from Cisco",
  },
];

export default function Credentials() {
  const [selectedCredential, setSelectedCredential] =
    useState<(typeof credentials)[number] | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (selectedCredential && !dialog.open) {
      dialog.showModal();
    } else if (!selectedCredential && dialog.open) {
      dialog.close();
    }
  }, [selectedCredential]);

  return (
    <>
      <section
        id="credentials"
        className="scroll-mt-[68px] bg-white py-16 text-[#171717] sm:py-20"
        aria-labelledby="credentials-heading"
      >
        <div className="layout-container">
          <div className="mb-8 flex items-end justify-between gap-6 sm:mb-10">
            <div>
              <ScrollHighlightParagraph className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#666]">
                Courses &amp; professional learning
              </ScrollHighlightParagraph>
              <h2
                id="credentials-heading"
                className="font-mono text-[clamp(40px,6vw,64px)] font-black uppercase leading-[0.98] tracking-[0.01em]"
              >
                <RandomLetterSwap text="Credentials" />
              </h2>
            </div>
            <ScrollHighlightParagraph className="hidden max-w-[340px] pb-1 text-sm leading-6 text-[#444] sm:block">
              Certificates documenting my ongoing learning across software
              engineering, front-end development, and network automation.
            </ScrollHighlightParagraph>
          </div>

          <ul className="m-0 grid list-none grid-cols-1 gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {credentials.map((credential) => (
              <li key={credential.title} className="min-w-0">
                <article className="flex h-full flex-col overflow-hidden border border-[#171717]/20 bg-white shadow-[0_3px_14px_rgba(0,0,0,0.035)]">
                  <button
                    type="button"
                    aria-label={`View certificate: ${credential.title}`}
                    onClick={() => setSelectedCredential(credential)}
                    className="relative block aspect-[1.91] w-full overflow-hidden bg-[#f1f1f1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#111]"
                  >
                    <Image
                      src={credential.image}
                      alt={credential.imageAlt}
                      fill
                      sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                      className="object-contain transition-transform duration-300 hover:scale-[1.02] motion-reduce:transition-none"
                    />
                  </button>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-mono text-base font-bold leading-snug">
                      {credential.title}
                    </h3>
                    <ScrollHighlightParagraph className="mt-2 text-sm text-[#555]">
                      {credential.provider}
                    </ScrollHighlightParagraph>
                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#171717]/10 pt-3 font-mono text-[11px] uppercase tracking-[0.04em] text-[#555]">
                      <span>{credential.date}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedCredential(credential)}
                        className="font-semibold text-[#171717] underline decoration-[#171717]/35 underline-offset-4 hover:decoration-[#171717] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111]"
                      >
                        View certificate
                      </button>
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <dialog
        ref={dialogRef}
        aria-labelledby="credential-dialog-title"
        onClose={() => setSelectedCredential(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            dialogRef.current?.close();
          }
        }}
        className="fixed m-auto w-[min(810px,calc(100vw-24px))] max-w-none rounded-2xl border-0 bg-[#f7f7f8] p-3 text-[#171717] shadow-2xl backdrop:bg-[#080b11]/75 backdrop:backdrop-blur-sm"
      >
        {selectedCredential && (
          <>
            <div className="flex min-h-12 items-center gap-3 px-1">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="shrink-0 rounded-full border border-[#171717]/15 bg-white px-3 py-1.5 text-xs font-medium hover:bg-[#f1f1f1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111]"
              >
                <span aria-hidden="true">&larr; </span>
                Back to certificates
              </button>
              <h2
                id="credential-dialog-title"
                className="min-w-0 flex-1 truncate font-sans text-sm font-bold"
              >
                {selectedCredential.title}
              </h2>
              <button
                type="button"
                aria-label="Close certificate preview"
                onClick={() => dialogRef.current?.close()}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#171717]/15 bg-white text-xl leading-none hover:bg-[#f1f1f1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111]"
              >
                <span aria-hidden="true">&times;</span>
              </button>
            </div>
            <CertificateReveal
              key={selectedCredential.image}
              src={selectedCredential.image}
              alt={selectedCredential.imageAlt}
            />
          </>
        )}
      </dialog>
    </>
  );
}
