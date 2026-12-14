"use client";

import { useState } from "react";
import Button from "./buttons";
import ShadowPlay from "./animations/ShadowPlay";

const navigationLinks = [
  { label: "Home", href: "#main-content" },
  { label: "Stack", href: "#stack" },
  { label: "Experience", href: "#experience" },
  { label: "Projects", href: "#projects" },
  { label: "Credentials", href: "#credentials" },
];

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  function closeMenu() {
    setIsMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-20 border-b border-[#171717]/25 bg-[#ffffff] text-[#171717]">
      <a
        className="absolute left-2 top-2 z-30 -translate-y-[160%] bg-[#c0c0c0] px-3 py-2 text-sm text-white focus:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111]"
        href="#main-content"
      >
        Skip to content
      </a>
      <div className="layout-container relative flex min-h-16 items-center justify-between gap-6 md:min-h-[68px]">
        <a
          className="inline-flex shrink-0 items-center gap-3 font-mono text-[clamp(17px,2.2vw,28px)] font-bold leading-none tracking-[0.015em] text-inherit no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111]"
          href="#main-content"
          onClick={closeMenu}
          aria-label="Vitalis Tembo, home"
        >
          <span className="font-sans text-[1.15em] font-normal" aria-hidden="true">
            &gt;
          </span>
          <ShadowPlay
            text="Vitalis Tembo"
            className="uppercase"
            style={{ width: "clamp(150px, 18vw, 220px)" }}
          />
        </a>

        <Button
          variant="menu"
          type="button"
          aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-controls="primary-navigation"
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
        >
          <span className="h-px w-[21px] bg-current" />
          <span className="h-px w-[21px] bg-current" />
          <span className="h-px w-[21px] bg-current" />
        </Button>

        <nav
          className={`${isMenuOpen ? "flex" : "hidden"} absolute left-[-16px] right-[-16px] top-full flex-col items-stretch gap-3 border-t border-[#171717]/20 bg-[#b6b6b6] px-4 pb-5 pt-2 lg:static lg:flex lg:flex-row lg:items-center lg:gap-8 lg:border-0 lg:bg-transparent lg:p-0`}
          id="primary-navigation"
          aria-label="Primary navigation"
        >
          <ul className="m-0 flex list-none flex-col items-stretch gap-0 p-0 lg:flex-row lg:items-center lg:gap-6 xl:gap-8">
            {navigationLinks.map(({ label, href }, index) => (
              <li key={label}>
                <a
                  className={`relative inline-block py-3 font-mono text-xs font-medium uppercase tracking-[0.025em] text-inherit no-underline after:absolute after:bottom-[7px] after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-current after:transition-transform hover:after:scale-x-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111] focus-visible:after:scale-x-100 lg:py-2 lg:after:bottom-[3px] ${index === 0 ? "after:scale-x-100" : ""}`}
                  href={href}
                  aria-current={index === 0 ? "page" : undefined}
                  onClick={closeMenu}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <Button
            href="#contact"
            onClick={closeMenu}
          >
            Let&apos;s connect
          </Button>
        </nav>
      </div>
    </header>
  );
}
