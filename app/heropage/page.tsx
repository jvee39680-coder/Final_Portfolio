import Image from "next/image";
import Button from "../../components/buttons";
import FluidText from "../../components/FluidText";
import ScrollHighlightParagraph from "../../components/animations/ScrollHighlightParagraph";

export default function Hero() {
  return (
    <section
      id="main-content"
      className="relative flex pb-50 min-h-[calc(100vh-68px)] scroll-mt-[68px] items-center overflow-hidden bg-[#fafafa] pb-12 pt-20 sm:pt-24"
    >
      <div className="layout-container grid items-center gap-12 sm:pl-[74px] lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)] lg:gap-[clamp(32px,7vw,90px)] lg:pl-0">
        <div className="min-w-0">
          <div className="mb-8 flex flex-wrap items-center gap-4 sm:mb-10">
            <span className="border border-[#bfc4c7] px-3 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.04em] text-[#202225] sm:text-xs">
              Aspiring full-stack development
            </span>
            <span className="font-mono text-xs font-semibold text-[#343434] sm:text-sm">
              Software_Ready: TRUE
            </span>
          </div>

          <h1 data-fluid-text className="relative mb-10 font-mono text-[clamp(64px,8.5vw,112px)] font-black leading-[1.02] tracking-[0.035em] text-black sm:mb-12">
            <span data-fluid-line className="block opacity-0">VITALIS</span>
            <span data-fluid-line className="block opacity-0">TEMBO</span>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <FluidText
                text={"VITALIS\nTEMBO"}
                color="#000000"
                autoPlayOnNonHover
                font={{
                  fontFamily: "monospace",
                  fontWeight: 900,
                  fontSize: "clamp(64px, 8.5vw, 112px)",
                  lineHeight: "1.02em",
                  letterSpacing: "0.035em",
                  textAlign: "left",
                }}
              />
            </div>
          </h1>

          <ScrollHighlightParagraph className="max-w-[590px] text-base leading-[1.65] tracking-[0.01em] text-[#242424] sm:text-lg">
            I build practical, user-friendly digital solutions while developing
            my skills through hands-on projects, continuous learning, and
            real-world problem solving.
          </ScrollHighlightParagraph>

          <div className="mt-8 flex flex-wrap gap-5">
            <Button href="#projects" className="uppercase py-3">
              View selected work
              <span aria-hidden="true" className="ml-2">
                
              </span>
            </Button>
            <Button
              href="https://github.com/jvee39680-coder"
              target="_blank"
              rel="noreferrer"
              className="border py-3 border-[#171717]/30 bg-transparent uppercase text-black hover:bg-[#171717] hover:text-white"
            >
              View GitHub
            </Button>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[420px] border border-[#171717]/30 bg-white p-5 shadow-[0_12px_35px_rgba(0,0,0,0.08)] sm:p-6 lg:mx-0 lg:justify-self-end">
          <div className="group relative aspect-[0.74] overflow-hidden bg-[#0f1115]">
            <Image
              src="/assets/vitalis-tembo-color-hires.png"
              alt="Portrait of Vitalis Tembo"
              fill
              priority
              sizes="(max-width: 1024px) 420px, 420px"
              className="portrait-hover-grayscale object-cover object-[center_12%] transition-[filter] duration-500 motion-reduce:transition-none"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
