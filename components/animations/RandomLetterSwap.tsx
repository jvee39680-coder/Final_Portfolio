"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  motion,
  useAnimate,
  useInView,
  useReducedMotion,
} from "framer-motion";

type RandomLetterSwapProps = {
  text: string;
  className?: string;
  decorative?: boolean;
  stagger?: number;
};

function shuffle(values: number[]) {
  const shuffled = [...values];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

export default function RandomLetterSwap({
  text,
  className,
  decorative = false,
  stagger = 0.035,
}: RandomLetterSwapProps) {
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const prefersReducedMotion = useReducedMotion();
  const isInView = useInView(scope, { amount: 0.25 });
  const hasEnteredView = useRef(false);
  const words = text.split(/(\s+)/).map((word, wordIndex, allWords) => ({
    word,
    firstIndex: Array.from(allWords.slice(0, wordIndex).join("")).length,
  }));

  const animateLetters = useCallback(
    (visible: boolean) => {
      if (prefersReducedMotion) return;

      const indices = Array.from(text).flatMap((character, index) =>
        /\s/.test(character) ? [] : [index],
      );

      shuffle(indices).forEach((index, order) => {
        const transition = {
          type: "spring" as const,
          duration: 0.8,
          delay: order * stagger,
        };

        void animate(
          `.letter-${index}`,
          { y: visible ? "-100%" : "0%" },
          transition,
        );
        void animate(
          `.secondary-${index}`,
          { y: visible ? "-100%" : "100%" },
          transition,
        );
      });
    },
    [animate, prefersReducedMotion, stagger, text],
  );

  useEffect(() => {
    if (isInView) {
      hasEnteredView.current = true;
      animateLetters(true);
    } else if (hasEnteredView.current) {
      animateLetters(false);
    }
  }, [animateLetters, isInView]);

  return (
    <span
      ref={scope}
      className={className}
      aria-hidden={decorative || undefined}
    >
      {!decorative && (
        <span className="sr-only">{text.replace(/\s+/g, " ").trim()}</span>
      )}
      <span aria-hidden="true">
        {words.map(({ word, firstIndex }, wordIndex) => {
          if (/^\s+$/.test(word)) {
            return (
              <span className="whitespace-pre" key={`space-${wordIndex}`}>
                {word}
              </span>
            );
          }

          const letters = Array.from(word);

          return (
            <span className="inline-flex whitespace-nowrap" key={`word-${wordIndex}`}>
              {letters.map((letter, index) => {
                const currentIndex = firstIndex + index;

                return (
                  <span
                    className="relative inline-flex overflow-hidden align-bottom"
                    key={`${currentIndex}-${letter}`}
                  >
                    <motion.span
                      className={`letter-${currentIndex} inline-block`}
                      style={{ lineHeight: "inherit" }}
                    >
                      {letter}
                    </motion.span>
                    <motion.span
                      className={`secondary-${currentIndex} absolute left-0 top-full`}
                      style={{ lineHeight: "inherit" }}
                    >
                      {letter}
                    </motion.span>
                  </span>
                );
              })}
            </span>
          );
        })}
      </span>
    </span>
  );
}
