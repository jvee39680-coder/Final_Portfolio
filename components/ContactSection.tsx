import Button from "./buttons";
import CursorRingField from "./animations/CursorRingField";
import RandomLetterSwap from "./animations/RandomLetterSwap";
import ScrollHighlightParagraph from "./animations/ScrollHighlightParagraph";

export default function ContactSection() {
  return (
    <section
      id="contact"
      className="relative isolate scroll-mt-[68px] overflow-hidden border-y border-[#171717]/10 bg-[linear-gradient(110deg,#f7f7f7_0%,#e8f0f4_52%,#f7f7f7_100%)] px-5 py-16 text-center text-[#171717] sm:py-20"
      aria-labelledby="contact-heading"
    >
      <CursorRingField
        background="transparent"
        density={120}
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
          minWidth: 0,
          minHeight: 0,
        }}
      />

      <div className="relative z-10">
        <ScrollHighlightParagraph className="mb-6 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#555]">
          Available for projects
        </ScrollHighlightParagraph>

        <h2
          id="contact-heading"
          className="mx-auto max-w-[720px] font-sans text-[clamp(30px,6vw,48px)] font-bold uppercase leading-[1.12] tracking-[-0.035em]"
        >
          <RandomLetterSwap
            text={"Ready to build the\nnext software"}
            className="block"
          />
        </h2>

        <ScrollHighlightParagraph className="mx-auto mt-8 max-w-[680px] text-sm leading-6 text-[#252525]">
          I&apos;m open to junior front-end opportunities, internships, and
          collaborative projects. I enjoy turning ideas into functional web
          experiences using HTML, CSS, JavaScript, and Next.js, while
          continuously learning and improving my skills.
        </ScrollHighlightParagraph>

        <Button
          href="mailto:tembovitalis@gmail.com"
          className="mt-16 text-[10px] font-sans font-semibold"
        >
          tembovitalis@gmail.com
        </Button>
      </div>
    </section>
  );
}
