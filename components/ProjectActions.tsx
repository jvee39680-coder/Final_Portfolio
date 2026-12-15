"use client";

import { useEffect, useState } from "react";

type ProjectAction = {
  label: string;
  href: string;
  primary: boolean;
};

export default function ProjectActions({
  actions,
  requiresDesktop,
}: {
  actions: ProjectAction[];
  requiresDesktop: boolean;
}) {
  const [showDesktopNotice, setShowDesktopNotice] = useState(requiresDesktop);

  useEffect(() => {
    if (!requiresDesktop) {
      return;
    }

    const mediaQuery = window.matchMedia("(max-width: 1023px)");
    const updateRestriction = () => setShowDesktopNotice(mediaQuery.matches);

    updateRestriction();
    mediaQuery.addEventListener("change", updateRestriction);
    return () => mediaQuery.removeEventListener("change", updateRestriction);
  }, [requiresDesktop]);

  return (
    <div className="mt-5 flex flex-wrap gap-3 border-t border-[#171717]/10 pt-4">
      {actions.map((action) => (
        <a
          key={action.label}
          href={showDesktopNotice ? "/desktop-required" : action.href}
          target={showDesktopNotice ? undefined : "_blank"}
          rel={showDesktopNotice ? undefined : "noreferrer"}
          className={`inline-flex min-h-10 items-center justify-center px-4 font-mono text-[11px] font-semibold uppercase tracking-[0.04em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111] motion-reduce:transition-none ${
            action.primary
              ? "bg-[#111] text-white hover:bg-[#343434]"
              : "border border-[#171717]/25 bg-transparent text-[#171717] hover:bg-[#171717] hover:text-white"
          }`}
        >
          {action.label}
        </a>
      ))}
    </div>
  );
}
