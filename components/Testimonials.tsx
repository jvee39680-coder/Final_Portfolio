"use client";

import { useRef } from "react";
import ShardCarousel, {
  type ShardCarouselHandle,
} from "./animations/ShardCarousel";
import RandomLetterSwap from "./animations/RandomLetterSwap";
import ScrollHighlightParagraph from "./animations/ScrollHighlightParagraph";

const feedbackCards = [
  "/assets/testimonials/feedback-01.svg",
  "/assets/testimonials/feedback-02.svg",
  "/assets/testimonials/feedback-03.svg",
  "/assets/testimonials/feedback-04.svg",
  "/assets/testimonials/feedback-05.svg",
  "/assets/testimonials/feedback-06.svg",
  "/assets/testimonials/feedback-07.svg",
  "/assets/testimonials/feedback-08.svg",
  "/assets/testimonials/feedback-09.svg",
  "/assets/testimonials/feedback-10.svg",
];
const placeholderFeedback =
  "Real feedback from my instructors will be featured here soon as I continue my learning journey.";

export default function Testimonials() {
  const carouselRef = useRef<ShardCarouselHandle>(null);

  return (
    <section
      id="testimonials"
      className="scroll-mt-[68px] bg-white py-16 text-[#171717] sm:py-20"
      aria-labelledby="testimonials-heading"
    >
      <div className="layout-container">
        <div className="border-b border-[#171717]/10 pb-6">
          <ScrollHighlightParagraph className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#555]">
            Testimonials
          </ScrollHighlightParagraph>
          <h2
            id="testimonials-heading"
            className="font-mono text-[clamp(36px,5vw,56px)] font-black uppercase leading-[0.98] tracking-[0.01em]"
          >
            <RandomLetterSwap text="What People Say" />
          </h2>
        </div>

        <div className="relative mt-6">
          <ShardCarousel
            ref={carouselRef}
            ariaLabel="Testimonials carousel. Drag, scroll, or use the arrow keys."
            images={feedbackCards}
            background="#ffffff"
            cardWidth={360}
            cardHeight={450}
            radius={18}
            sideDepth={2}
            delay={4}
            style={{
              height: "clamp(400px, 55vw, 560px)",
              aspectRatio: "auto",
            }}
          />
          <ScrollHighlightParagraph className="sr-only">
            {placeholderFeedback}
          </ScrollHighlightParagraph>

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => carouselRef.current?.step("previous")}
              className="inline-flex h-10 w-10 items-center justify-center border border-[#171717]/25 font-mono text-lg transition-colors hover:bg-[#171717] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]"
              aria-label="Previous testimonials"
            >
              <span aria-hidden="true">&larr;</span>
            </button>
            <button
              type="button"
              onClick={() => carouselRef.current?.step("next")}
              className="inline-flex h-10 w-10 items-center justify-center border border-[#171717]/25 font-mono text-lg transition-colors hover:bg-[#171717] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]"
              aria-label="Next testimonials"
            >
              <span aria-hidden="true">&rarr;</span>
            </button>
          </div>
        </div>

        <ScrollHighlightParagraph className="mt-1 border-y border-[#171717]/10 py-3 text-center font-mono text-base font-black uppercase text-[#b8b8b8] sm:text-lg">
          Coming Soon
        </ScrollHighlightParagraph>
      </div>
    </section>
  );
}
