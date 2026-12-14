import TypewriterText from "./animations/TypewriterText";
import RandomLetterSwap from "./animations/RandomLetterSwap";
import ScrollHighlightParagraph from "./animations/ScrollHighlightParagraph";

export default function TechnicalOverview() {
  return (
    <section
      id="stack"
      className="scroll-mt-[68px] bg-[#fafafa] pb-30  text-[#171717]"
      aria-label="Technical overview"
    >
      <div className="layout-container">
        <div className="grid border-t border-[#171717]/20 sm:grid-cols-3">
          <article className="border-b border-[#171717]/20 py-10 sm:border-b-0 sm:border-r sm:px-8 sm:py-12 sm:first:pl-0">
            <ScrollHighlightParagraph className="font-mono text-[clamp(36px,4vw,48px)] font-bold leading-none">
              <TypewriterText text="10+" />
            </ScrollHighlightParagraph>
            <h2 className="mt-4 font-mono text-xs font-semibold uppercase tracking-[0.02em]">
              <RandomLetterSwap text="Months as software developer student" />
            </h2>
            <ScrollHighlightParagraph className="mt-3 max-w-[260px] font-mono text-[11px] leading-[1.45] text-[#555]">
              Building responsive interfaces and interactive web applications.
            </ScrollHighlightParagraph>
          </article>

          <article className="border-b border-[#171717]/20 py-10 sm:border-b-0 sm:border-r sm:px-8 sm:py-12">
            <ScrollHighlightParagraph className="font-mono text-[clamp(36px,4vw,48px)] font-bold leading-none">
              <TypewriterText text="3+" delay={180} />
            </ScrollHighlightParagraph>
            <h2 className="mt-4 font-mono text-xs font-semibold uppercase tracking-[0.02em]">
              <RandomLetterSwap text="Selected projects & redevelopments" />
            </h2>
            <ScrollHighlightParagraph className="mt-3 max-w-[260px] font-mono text-[11px] leading-[1.45] text-[#555]">
              Developing practical software projects through experimentation and hands-on learning.
            </ScrollHighlightParagraph>
          </article>

          <article className="py-10 sm:px-8 sm:py-12 sm:last:pr-0">
            <ScrollHighlightParagraph className="font-mono text-[clamp(36px,4vw,48px)] font-bold leading-none">
              <TypewriterText text="FRONT-END" delay={360} />
            </ScrollHighlightParagraph>
            <h2 className="mt-4 font-mono text-xs font-semibold uppercase tracking-[0.02em]">
              <RandomLetterSwap text="Front-end & full-stack development" />
            </h2>
            <ScrollHighlightParagraph className="mt-3 max-w-[290px] font-mono text-[11px] leading-[1.45] text-[#555]">
              Exploring full-stack development, AI-powered applications, and modern software architecture.
            </ScrollHighlightParagraph>
          </article>
        </div>

        <div className="grid items-start border-t border-[#171717]/20 py-10 sm:grid-cols-[1fr_1fr] sm:py-12 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <ScrollHighlightParagraph className="mb-6 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#555]">
              Technical stack
            </ScrollHighlightParagraph>
            <h2 className="max-w-[520px] font-mono text-[clamp(42px,6vw,64px)] font-black leading-[0.98] uppercase tracking-[0.01em]">
              <RandomLetterSwap text={"Technical\nEcosystem"} className="block" />
            </h2>
          </div>
          <ScrollHighlightParagraph className="mt-8 max-w-[430px] border-l-2 border-[#171717] pl-5 text-[13px] leading-[1.45] text-[#272727] sm:mt-12 lg:mt-14">
            A growing technical ecosystem focused on building practical, digital solutions, spanning frontend
            development, backend systems, AI automation, and cloud operations.
          </ScrollHighlightParagraph>
        </div>
      </div>
    </section>
  );
}
