"use client";

import {
  Children,
  Fragment,
  cloneElement,
  isValidElement,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const DIM_OPACITY = 0.45;

function splitIntoWords(children: ReactNode): ReactNode {
  return Children.map(children, (child) => {
    if (typeof child === "string") {
      return child.split(/(\s+)/).map((part, index) =>
        /^\s+$/.test(part) ? (
          part
        ) : (
          <span className="scroll-highlight-word" key={`word-${index}`}>
            {part}
          </span>
        ),
      );
    }

    if (typeof child === "number") {
      return <span className="scroll-highlight-word">{child}</span>;
    }

    if (isValidElement<{ children?: ReactNode }>(child)) {
      if (
        (typeof child.type === "string" || child.type === Fragment) &&
        child.props.children !== undefined
      ) {
        return cloneElement(child, {
          children: splitIntoWords(child.props.children),
        });
      }

      return <span className="scroll-highlight-word">{child}</span>;
    }

    return child;
  });
}

type ScrollHighlightParagraphProps = {
  children: ReactNode;
  className?: string;
};

export default function ScrollHighlightParagraph({
  children,
  className,
}: ScrollHighlightParagraphProps) {
  const paragraphRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const paragraph = paragraphRef.current;
    if (!paragraph || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const targets = paragraph.querySelectorAll(".scroll-highlight-word");
    const context = gsap.context(() => {
      gsap.set(targets, { opacity: DIM_OPACITY });
      gsap.to(targets, {
        opacity: 1,
        stagger: 6,
        ease: "none",
        scrollTrigger: {
          trigger: paragraph,
          start: "top 80%",
          end: "bottom center",
          scrub: true,
        },
      });
    }, paragraph);

    return () => context.revert();
  }, []);

  return (
    <p ref={paragraphRef} className={className}>
      {splitIntoWords(children)}
    </p>
  );
}
