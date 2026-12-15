"use client";

import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";

type ChatMessage = {
  id: string;
  role: "assistant" | "visitor";
  content: string;
};

type ChatResponse = {
  reply?: unknown;
  prototype?: unknown;
  error?: unknown;
};

const MAX_CONTEXT_MESSAGES = 6;

function renderMessageContent(content: string) {
  return content
    .split(/(https?:\/\/[^\s]+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,})/g)
    .map((part, index) => {
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(part);
      const isExternalLink = /^https?:\/\//i.test(part);
      if (!isEmail && !isExternalLink) return part;

      const punctuation = part.match(/[.,!?;:)\]]+$/)?.[0] ?? "";
      const url = punctuation ? part.slice(0, -punctuation.length) : part;

      return (
        <Fragment key={`${part}-${index}`}>
          <a
            className="break-all underline underline-offset-2"
            href={isEmail ? `mailto:${part}` : url}
            rel={isExternalLink ? "noopener noreferrer" : undefined}
            target={isExternalLink ? "_blank" : undefined}
          >
            {isEmail ? part : url}
          </a>
          {punctuation}
        </Fragment>
      );
    });
}

const suggestedQuestions = [
  "What projects has Vitalis built?",
  "What skills are listed?",
  "How can I get in touch?",
];

const welcomeMessage: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I can answer questions about the projects, skills, experience, and contact details shown on this portfolio.",
};

export default function PortfolioChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: "auto" });
  }, [messages, isLoading, error]);

  async function sendMessage(rawMessage: string) {
    const message = rawMessage.trim();
    if (!message || isLoading) return;

    const history = messages
      .filter((entry) => entry.id !== welcomeMessage.id)
      .slice(-MAX_CONTEXT_MESSAGES)
      .map(({ role, content }) => ({ role, content }));
    setInput("");
    setError(null);
    setMessages((currentMessages) => [
      ...currentMessages,
      {
        id: `${Date.now()}-visitor`,
        role: "visitor",
        content: message,
      },
    ]);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history }),
      });
      const result = (await response.json()) as ChatResponse;

      if (!response.ok) {
        const errorMessage =
          typeof result.error === "string"
            ? result.error
            : "The prototype could not answer right now.";
        throw new Error(errorMessage);
      }

      const reply = result.reply;
      if (result.prototype !== true || typeof reply !== "string") {
        throw new Error("The prototype returned an unexpected response.");
      }

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          id: `${Date.now()}-assistant`,
          role: "assistant",
          content: reply,
        },
      ]);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The prototype could not answer right now. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  function closeChat() {
    setIsOpen(false);
    launcherRef.current?.focus();
  }

  return (
    <>
      {isOpen && (
        <section
          aria-labelledby="portfolio-chat-title"
          className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-40 flex max-h-[min(38rem,calc(100dvh-7rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden border border-[#171717]/20 bg-white text-[#171717] shadow-[0_12px_35px_rgba(0,0,0,0.18)]"
          id="portfolio-chat-panel"
          role="dialog"
        >
          <header className="flex items-start justify-between gap-4 border-b border-white/20 bg-[#111] px-4 py-4 text-white">
            <div>
              <h2
                className="mt-1 font-mono text-sm font-bold uppercase tracking-[0.04em]"
                id="portfolio-chat-title"
              >
                Portfolio assistant
              </h2>
            </div>
            <button
              aria-label="Close portfolio chat"
              className="flex size-9 shrink-0 items-center justify-center border border-white/30 text-xl leading-none transition-colors hover:bg-white hover:text-[#111] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              onClick={closeChat}
              type="button"
            >
              <span aria-hidden="true">&times;</span>
            </button>
          </header>

          <div
            aria-label="Conversation"
            aria-live="polite"
            className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4"
            role="log"
          >
            {messages.map((message) => (
              <article
                className={`max-w-[90%] ${
                  message.role === "visitor" ? "ml-auto" : "mr-auto"
                }`}
                key={message.id}
              >
                <p
                  className={`whitespace-pre-wrap border px-3 py-2.5 text-sm leading-6 ${
                    message.role === "visitor"
                      ? "border-[#111] bg-[#111] text-white"
                      : "border-[#171717]/15 bg-[#f7f7f7] text-[#222]"
                  }`}
                >
                  {renderMessageContent(message.content)}
                </p>
              </article>
            ))}

            {messages.length === 1 && (
              <div className="space-y-2 pt-1">
                <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.08em] text-[#666]">
                  Suggested questions
                </p>
                {suggestedQuestions.map((question) => (
                  <button
                    className="block w-full border border-[#171717]/20 px-3 py-2 text-left text-xs leading-5 transition-colors hover:bg-[#f1f1f1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111] disabled:cursor-wait disabled:opacity-60"
                    disabled={isLoading}
                    key={question}
                    onClick={() => void sendMessage(question)}
                    type="button"
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}

            {isLoading && (
              <p
                className="mr-auto max-w-[90%] border border-[#171717]/15 bg-[#f7f7f7] px-3 py-2.5 text-sm text-[#555]"
                role="status"
              >
                Preparing reply…
              </p>
            )}
            {error && (
              <p
                className="border border-red-800/30 bg-red-50 px-3 py-2.5 text-sm leading-5 text-red-900"
                role="alert"
              >
                {error}
              </p>
            )}
            <div ref={endOfMessagesRef} />
          </div>

          <form
            className="flex gap-2 border-t border-[#171717]/15 bg-white p-3"
            onSubmit={handleSubmit}
          >
            <label className="sr-only" htmlFor="portfolio-chat-input">
              Your message
            </label>
            <input
              autoComplete="off"
              className="min-w-0 flex-1 border border-[#171717]/25 px-3 py-2.5 text-sm text-[#171717] outline-none placeholder:text-[#777] focus:border-[#111] focus:ring-1 focus:ring-[#111] disabled:bg-[#f3f3f3]"
              disabled={isLoading}
              id="portfolio-chat-input"
              maxLength={500}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about the portfolio…"
              ref={inputRef}
              value={input}
            />
            <button
              className="min-h-10 shrink-0 bg-[#111] px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.04em] text-white transition-colors hover:bg-[#343434] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isLoading || input.trim().length === 0}
              type="submit"
            >
              Send
            </button>
          </form>
        </section>
      )}

      <button
        aria-controls={isOpen ? "portfolio-chat-panel" : undefined}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close portfolio assistant" : "Open portfolio assistant"}
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 inline-flex min-h-12 items-center gap-2 border border-[#111] bg-[#111] px-4 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-white shadow-[0_4px_14px_rgba(0,0,0,0.18)] transition-colors hover:bg-[#343434] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111] motion-reduce:transition-none"
        onClick={() => setIsOpen((open) => !open)}
        ref={launcherRef}
        type="button"
      >
        <svg
          aria-hidden="true"
          className="size-4"
          fill="none"
          viewBox="0 0 24 24"
        >
          <path
            d="M4 5.75A2.75 2.75 0 0 1 6.75 3h10.5A2.75 2.75 0 0 1 20 5.75v7.5A2.75 2.75 0 0 1 17.25 16H11l-5.5 4v-4.25A2.75 2.75 0 0 1 4 13.25v-7.5Z"
            stroke="currentColor"
            strokeLinejoin="round"
            strokeWidth="1.7"
          />
          <path
            d="M8 8h8M8 11.5h5"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.7"
          />
        </svg>
        {isOpen ? "Chat open" : "Ask me"}
      </button>
    </>
  );
}
