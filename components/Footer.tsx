import RandomLetterSwap from "./animations/RandomLetterSwap";
import ScrollHighlightParagraph from "./animations/ScrollHighlightParagraph";

const footerLinks = [
  { label: "Home", href: "#main-content" },
  { label: "Stack", href: "#stack" },
  { label: "Experience", href: "#experience" },
  { label: "Projects", href: "#projects" },
];

function MailIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-4">
      <rect
        x="3"
        y="5"
        width="19"
        height="17"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="m4.5 7 7.5 6 7.5-6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-4">
      <rect
        x="3"
        y="3"
        width="19"
        height="19"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M8 10v7M8 7.5v.01M12 17v-4a3 3 0 0 1 6 0v4M12 10v7"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="size-5">
      <path d="M12 2.8a9.2 9.2 0 0 0-2.91 17.93c.46.08.63-.2.63-.44v-1.7c-2.57.56-3.11-1.09-3.11-1.09-.42-1.07-1.03-1.35-1.03-1.35-.84-.58.06-.57.06-.57.93.07 1.42.96 1.42.96.83 1.41 2.17 1 2.7.77.08-.6.32-1.01.58-1.24-2.05-.23-4.21-1.03-4.21-4.57 0-1.01.36-1.84.95-2.48-.1-.23-.41-1.18.09-2.45 0 0 .78-.25 2.53.95A8.8 8.8 0 0 1 12 7.93c.79 0 1.57.1 2.31.31 1.75-1.2 2.53-.95 2.53-.95.5 1.27.19 2.22.09 2.45.59.64.95 1.47.95 2.48 0 3.55-2.16 4.33-4.22 4.56.33.29.63.85.63 1.71v2.53c0 .24.17.53.64.44A9.2 9.2 0 0 0 12 2.8Z" />
    </svg>
  );
}

export default function Footer() {
  return (
    <footer className="border-t border-[#171717]/10 bg-white py-14 text-[#171717] sm:py-16">
      <div className="layout-container grid max-w-[800px] gap-10 sm:grid-cols-[minmax(0,1.8fr)_minmax(100px,0.55fr)_minmax(100px,0.55fr)] sm:gap-12">
        <div>
          <a
            href="#main-content"
            className="font-mono text-xl font-black uppercase tracking-[0.01em] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111]"
          >
            Vitalis Tembo
          </a>
          <ScrollHighlightParagraph className="mt-1 text-xs">
            Open to Junior Developer Opportunities
          </ScrollHighlightParagraph>
          <h2 className="mt-3 text-sm font-bold">
            <RandomLetterSwap text="Building ideas into meaningful web experiences." />
          </h2>
          <ScrollHighlightParagraph className="mt-2 max-w-[46ch] text-xs leading-[1.65] text-[#444]">
            I&apos;m an aspiring Full-Stack Developer with a foundation in HTML,
            CSS and JavaScript, currently expanding my skills in React and
            Next.js. I enjoy creating interactive websites, exploring modern
            web technologies, and turning ideas into practical digital
            experiences. I&apos;m eager to keep learning, contribute to
            real-world projects, and grow alongside other developers.
          </ScrollHighlightParagraph>
        </div>

        <nav aria-label="Footer navigation">
          <h2 className="font-mono text-[10px] text-[#555]">
            <RandomLetterSwap text="Navigation" />
          </h2>
          <ul className="mt-3 flex list-none flex-col items-start gap-3 p-0">
            {footerLinks.map(({ label, href }) => (
              <li key={label}>
                <a
                  href={href}
                  className="font-mono text-[10px] uppercase underline decoration-[#171717]/40 underline-offset-2 hover:decoration-[#171717] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111]"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Social links">
          <h2 className="font-mono text-[10px] text-[#555]">
            <RandomLetterSwap text="Socials" />
          </h2>
          <ul className="mt-3 flex list-none items-center gap-3 p-0">
            <li>
              <a
                href="mailto:tembovitalis@gmail.com"
                aria-label="Email Vitalis Tembo"
                className="text-[#777] hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111]"
              >
                <MailIcon />
              </a>
            </li>
            <li>
              <a
                href="https://www.linkedin.com/in/vitalis-tembo-a557ab404/"
                target="_blank"
                rel="noreferrer"
                aria-label="Vitalis Tembo on LinkedIn"
                className="text-[#777] hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111]"
              >
                <LinkedInIcon />
              </a>
            </li>
            <li>
              <a
                href="https://github.com/jvee39680-coder"
                target="_blank"
                rel="noreferrer"
                aria-label="Vitalis Tembo on GitHub"
                className="text-[#777] hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111]"
              >
                <GitHubIcon />
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
