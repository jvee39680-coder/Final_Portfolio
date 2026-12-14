"use client";

import { useEffect, useRef, useState } from "react";

type TypewriterTextProps = {
  text: string;
  delay?: number;
};

export default function TypewriterText({
  text,
  delay = 0,
}: TypewriterTextProps) {
  const [displayText, setDisplayText] = useState(text);
  const [hasStarted, setHasStarted] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (
      !container ||
      hasStarted ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          setDisplayText("");
          setHasStarted(true);
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, [hasStarted]);

  useEffect(() => {
    if (!hasStarted || !text) return;

    let characterIndex = 0;
    let isDeleting = false;
    let timeoutId: number;

    function animateText() {
      characterIndex += isDeleting ? -1 : 1;
      setDisplayText(text.slice(0, characterIndex));

      if (!isDeleting && characterIndex === text.length) {
        isDeleting = true;
        timeoutId = window.setTimeout(animateText, 1200);
      } else if (isDeleting && characterIndex === 0) {
        isDeleting = false;
        timeoutId = window.setTimeout(animateText, 350);
      } else {
        timeoutId = window.setTimeout(animateText, isDeleting ? 45 : 70);
      }
    }

    timeoutId = window.setTimeout(animateText, delay + 70);
    return () => window.clearTimeout(timeoutId);
  }, [delay, hasStarted, text]);

  return (
    <span ref={containerRef} className="typewriter-shell">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="typewriter-measure">
        {text}
      </span>
      <span aria-hidden="true" className="typewriter-output">
        {displayText}
        <span className="typewriter-cursor" />
      </span>
    </span>
  );
}
