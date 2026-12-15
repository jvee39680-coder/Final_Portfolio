import {
  getPortfolioPrototypeResponse,
  type PortfolioConversationMessage,
} from "../../../lib/portfolioAssistant";

const MAX_REQUEST_BYTES = 8_192;
const MAX_MESSAGE_LENGTH = 500;
const MAX_HISTORY_MESSAGE_LENGTH = 2_000;
const MAX_HISTORY_MESSAGES = 6;
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 6;
const MAX_TRACKED_CLIENTS = 500;

type RateLimitBucket = {
  windowStartedAt: number;
  requestCount: number;
};

type JsonBodyResult =
  | { ok: true; value: unknown }
  | { ok: false; status: number; error: string };

type ChatRequestBody = {
  message: string;
  history?: PortfolioConversationMessage[];
};

// Prototype-only limiter; serverless deployments need a shared rate-limit store.
const rateLimitBuckets = new Map<string, RateLimitBucket>();

function isConversationMessage(
  value: unknown,
): value is PortfolioConversationMessage {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).length === 2 &&
    "role" in value &&
    (value.role === "assistant" || value.role === "visitor") &&
    "content" in value &&
    typeof value.content === "string" &&
    value.content.trim().length > 0 &&
    value.content.length <= MAX_HISTORY_MESSAGE_LENGTH
  );
}

function isMessageBody(value: unknown): value is ChatRequestBody {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    "message" in value &&
    typeof value.message === "string" &&
    Object.keys(value).every((key) => key === "message" || key === "history") &&
    (!("history" in value) ||
      (Array.isArray(value.history) &&
        value.history.length <= MAX_HISTORY_MESSAGES &&
        value.history.every(isConversationMessage)))
  );
}

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
  headers: HeadersInit = {},
) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

function getClientKey(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const forwardedAddress = forwardedFor?.split(",")[0]?.trim();
  const realAddress = request.headers.get("x-real-ip")?.trim();
  return forwardedAddress || realAddress || "local";
}

function isRateLimited(clientKey: string, now: number) {
  for (const [key, bucket] of rateLimitBuckets) {
    if (now - bucket.windowStartedAt >= RATE_LIMIT_WINDOW_MS) {
      rateLimitBuckets.delete(key);
    }
  }

  const bucketKey =
    rateLimitBuckets.has(clientKey) ||
    rateLimitBuckets.size < MAX_TRACKED_CLIENTS
      ? clientKey
      : "overflow";
  const bucket = rateLimitBuckets.get(bucketKey);

  if (!bucket || now - bucket.windowStartedAt >= RATE_LIMIT_WINDOW_MS) {
    rateLimitBuckets.set(bucketKey, {
      windowStartedAt: now,
      requestCount: 1,
    });
    return false;
  }

  if (bucket.requestCount >= MAX_REQUESTS_PER_WINDOW) {
    return true;
  }

  bucket.requestCount += 1;
  return false;
}

async function readJsonBody(request: Request): Promise<JsonBodyResult> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > MAX_REQUEST_BYTES) {
    return {
      ok: false,
      status: 413,
      error: "The request is too large.",
    };
  }

  if (!request.body) {
    return { ok: false, status: 400, error: "A JSON request body is required." };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    totalBytes += value.byteLength;
    if (totalBytes > MAX_REQUEST_BYTES) {
      await reader.cancel();
      return {
        ok: false,
        status: 413,
        error: "The request is too large.",
      };
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return { ok: true, value: JSON.parse(new TextDecoder().decode(bytes)) };
  } catch {
    return { ok: false, status: 400, error: "The request body must be valid JSON." };
  }
}

export async function POST(request: Request) {
  if (
    !request.headers
      .get("content-type")
      ?.toLowerCase()
      .includes("application/json")
  ) {
    return jsonResponse(
      { error: "Send the message as application/json." },
      415,
    );
  }

  if (isRateLimited(getClientKey(request), Date.now())) {
    return jsonResponse(
      { error: "Local prototype limit reached. Please wait a minute and try again." },
      429,
      { "Retry-After": "60" },
    );
  }

  const body = await readJsonBody(request);
  if (!body.ok) {
    return jsonResponse({ error: body.error }, body.status);
  }

  if (!isMessageBody(body.value)) {
    return jsonResponse(
      { error: "The request must contain a message string." },
      400,
    );
  }

  const message = body.value.message.trim();
  if (message.length === 0) {
    return jsonResponse({ error: "Enter a message before sending." }, 400);
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return jsonResponse(
      { error: `Messages must be ${MAX_MESSAGE_LENGTH} characters or fewer.` },
      400,
    );
  }

  return jsonResponse({
    reply: getPortfolioPrototypeResponse(message, body.value.history ?? []),
    prototype: true,
  });
}
