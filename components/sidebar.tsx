
function MailIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
      <rect x="3" y="5" width="19" height="17" rx="2" stroke="currentColor" strokeWidth="1.7" />
      <path d="m4.5 7 7.5 6 7.5-6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
      <rect x="3" y="3" width="19" height="19" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
      <path d="M8 10v7M8 7.5v.01M12 17v-4a3 3 0 0 1 6 0v4M12 10v7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="size-7">
      <path d="M12 2.8a9.2 9.2 0 0 0-2.91 17.93c.46.08.63-.2.63-.44v-1.7c-2.57.56-3.11-1.09-3.11-1.09-.42-1.07-1.03-1.35-1.03-1.35-.84-.58.06-.57.06-.57.93.07 1.42.96 1.42.96.83 1.41 2.17 1 2.7.77.08-.6.32-1.01.58-1.24-2.05-.23-4.21-1.03-4.21-4.57 0-1.01.36-1.84.95-2.48-.1-.23-.41-1.18.09-2.45 0 0 .78-.25 2.53.95A8.8 8.8 0 0 1 12 7.93c.79 0 1.57.1 2.31.31 1.75-1.2 2.53-.95 2.53-.95.5 1.27.19 2.22.09 2.45.59.64.95 1.47.95 2.48 0 3.55-2.16 4.33-4.22 4.56.33.29.63.85.63 1.71v2.53c0 .24.17.53.64.44A9.2 9.2 0 0 0 12 2.8Z" />
    </svg>
  );
}

export default function Sidebar() {
  return (
    <aside
      className="
        fixed
        left-[0px]
        top-[125px]
        z-20
        hidden
        h-[400px]
        w-[74px]
        flex-col
        items-center
        bg-white
        shadow-[2px_3px_7px_rgba(0,0,0,0.16)]
        sm:flex
      "
      aria-label="Social links"
    >
      <nav
        className="
          flex
          flex-col
          items-center
          gap-[34px]
          pt-[24px]
        "
        aria-label="Social navigation"
      >
        <a
          className="text-[#777] transition-colors hover:text-black"
          href="mailto:tembovitalis@gmail.com"
          aria-label="Email Vitalis Tembo"
        >
          <MailIcon />
        </a>

        <a
          className="text-[#777] transition-colors hover:text-black"
          href="https://www.linkedin.com/in/vitalis-tembo-a557ab404/"
          target="_blank"
          rel="noreferrer"
          aria-label="Vitalis Tembo on LinkedIn"
        >
          <LinkedInIcon />
        </a>

        <a
          className="text-[#777] transition-colors hover:text-black"
          href="https://github.com/jvee39680-coder"
          target="_blank"
          rel="noreferrer"
          aria-label="Vitalis Tembo on GitHub"
        >
          <GitHubIcon />
        </a>
      </nav>

      <span
        className="
          absolute
          bottom-[60px]
          -rotate-90
          font-mono
          text-2lg
          tracking-[0.08em]
          text-[#777]
        "
      >
        Connect
      </span>
    </aside>
  );
}
