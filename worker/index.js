import { createRemoteJWKSet, jwtVerify } from "jose";
import {
  ASK_JENO_MAINTENANCE_MODE,
  ASK_JENO_MAINTENANCE_MESSAGE
} from "../ask/maintenance-config.js";

const QUESTION_CATEGORIES = new Set([
  "General",
  "Jeno Music",
  "Swara",
  "Bug Report",
  "Feature Request",
  "Collaboration",
  "Other"
]);
const QUESTION_WINDOW_MS = 30 * 60 * 1000;
const QUESTION_LIMIT = 5;
const PUBLIC_PAGE_SIZE = 20;
const ADMIN_PAGE_SIZE = 30;
const MAX_BODY_BYTES = 16 * 1024;
const MAX_QUESTION_LENGTH = 2000;
const MAX_ANSWER_LENGTH = 5000;

let accessIssuer = "";
let accessJwks;

function jsonResponse(data, status, extraHeaders) {
  const headers = new Headers(extraHeaders);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("X-Frame-Options", "DENY");
  return new Response(JSON.stringify(data), { status: status, headers: headers });
}

function errorResponse(message, status, extraHeaders) {
  return jsonResponse({ error: message }, status, extraHeaders);
}

function withSecurityHeaders(response, cacheControl) {
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", cacheControl || "no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("X-Frame-Options", "DENY");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: headers
  });
}

function getAccessJwks(teamDomain) {
  const parsed = new URL(teamDomain);
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error("Cloudflare Access team domain must be a valid HTTPS origin.");
  }
  const issuer = parsed.origin;
  if (!accessJwks || accessIssuer !== issuer) {
    accessIssuer = issuer;
    accessJwks = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer));
  }
  return { issuer: issuer, jwks: accessJwks };
}

async function authorizeOwner(request, env) {
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || !env.OWNER_EMAIL) {
    return { ok: false, response: errorResponse("Owner authentication is not configured.", 503) };
  }

  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!token) {
    return { ok: false, response: errorResponse("Authentication required.", 401) };
  }

  try {
    const access = getAccessJwks(env.ACCESS_TEAM_DOMAIN);
    const verified = await jwtVerify(token, access.jwks, {
      issuer: access.issuer,
      audience: env.ACCESS_AUD,
      clockTolerance: 5
    });
    const email = typeof verified.payload.email === "string" ? verified.payload.email.toLowerCase() : "";
    if (!email || email !== env.OWNER_EMAIL.trim().toLowerCase()) {
      return { ok: false, response: errorResponse("Owner access only.", 403) };
    }
    return { ok: true };
  } catch (error) {
    console.warn("Cloudflare Access token verification failed.", error && error.code ? error.code : "invalid-token");
    return { ok: false, response: errorResponse("Authentication could not be verified.", 401) };
  }
}

async function readJsonBody(request) {
  if (!(request.headers.get("Content-Type") || "").toLowerCase().startsWith("application/json")) {
    return { response: errorResponse("Send the form as JSON.", 415) };
  }

  const announcedLength = Number(request.headers.get("Content-Length") || 0);
  if (announcedLength > MAX_BODY_BYTES) {
    return { response: errorResponse("The request is too large.", 413) };
  }
  if (!request.body) {
    return { response: errorResponse("A request body is required.", 400) };
  }

  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    total += part.value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      return { response: errorResponse("The request is too large.", 413) };
    }
    chunks.push(part.value);
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  chunks.forEach((chunk) => {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  });

  try {
    const value = JSON.parse(new TextDecoder().decode(bytes));
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return { response: errorResponse("The request body must be an object.", 400) };
    }
    return { value: value };
  } catch {
    return { response: errorResponse("The request body is not valid JSON.", 400) };
  }
}

function sameOriginRequest(request) {
  const origin = request.headers.get("Origin");
  return Boolean(origin && origin === new URL(request.url).origin);
}

function cleanText(value) {
  if (typeof value !== "string") return "";
  return value
    .normalize("NFC")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

function safePage(value) {
  const page = Number.parseInt(value || "1", 10);
  return Number.isInteger(page) && page >= 1 && page <= 10000 ? page : 1;
}

function likePattern(value) {
  return "%" + value.replace(/[!%_]/g, "!$&") + "%";
}

async function hashRateKey(ip, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(ip));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function checkSubmissionRate(request, env) {
  if (!env.RATE_LIMIT_HMAC_KEY || env.RATE_LIMIT_HMAC_KEY.length < 32) {
    return { response: errorResponse("Question submission is not configured.", 503) };
  }

  const now = Date.now();
  const windowStart = Math.floor(now / QUESTION_WINDOW_MS) * QUESTION_WINDOW_MS;
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const keyHash = await hashRateKey(ip, env.RATE_LIMIT_HMAC_KEY);

  await env.DB.prepare("DELETE FROM submission_rate_limits WHERE window_start < ?")
    .bind(windowStart - QUESTION_WINDOW_MS)
    .run();
  await env.DB.prepare(
    "INSERT INTO submission_rate_limits (key_hash, window_start, request_count) VALUES (?, ?, 1) " +
    "ON CONFLICT(key_hash) DO UPDATE SET " +
    "request_count = CASE WHEN submission_rate_limits.window_start = excluded.window_start " +
    "THEN submission_rate_limits.request_count + 1 ELSE 1 END, " +
    "window_start = excluded.window_start"
  ).bind(keyHash, windowStart).run();

  const rate = await env.DB.prepare(
    "SELECT request_count FROM submission_rate_limits WHERE key_hash = ?"
  ).bind(keyHash).first();
  if (rate && rate.request_count > QUESTION_LIMIT) {
    const retrySeconds = Math.ceil((windowStart + QUESTION_WINDOW_MS - now) / 1000);
    return {
      response: errorResponse("Too many questions were submitted. Please try again later.", 429, {
        "Retry-After": String(retrySeconds)
      })
    };
  }
  return { ok: true };
}

async function listPublicQuestions(url, env) {
  const search = (url.searchParams.get("q") || "").trim().slice(0, 100);
  const category = url.searchParams.get("category") || "";
  const page = safePage(url.searchParams.get("page"));
  if (category && !QUESTION_CATEGORIES.has(category)) {
    return errorResponse("Choose a valid question category.", 400);
  }

  const conditions = ["status = 'answered'", "published_at IS NOT NULL", "public_answer IS NOT NULL"];
  const params = [];
  if (search) {
    const pattern = likePattern(search);
    conditions.push("(question LIKE ? ESCAPE '!' OR public_answer LIKE ? ESCAPE '!')");
    params.push(pattern, pattern);
  }
  if (category) {
    conditions.push("category = ?");
    params.push(category);
  }
  params.push(PUBLIC_PAGE_SIZE + 1, (page - 1) * PUBLIC_PAGE_SIZE);

  const result = await env.DB.prepare(
    "SELECT id, category, question, public_answer, published_at FROM questions WHERE " +
    conditions.join(" AND ") +
    " ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?"
  ).bind(...params).all();
  const rows = result.results || [];
  return jsonResponse({
    items: rows.slice(0, PUBLIC_PAGE_SIZE).map((row) => ({
      id: row.id,
      category: row.category,
      question: row.question,
      answer: row.public_answer,
      publishedAt: row.published_at
    })),
    page: page,
    hasMore: rows.length > PUBLIC_PAGE_SIZE
  }, 200);
}

async function submitQuestion(request, env, context) {
  if (!sameOriginRequest(request)) return errorResponse("This request could not be verified.", 403);
  if (!env.DB) return errorResponse("Question submission is temporarily unavailable.", 503);

  const parsed = await readJsonBody(request);
  if (parsed.response) return parsed.response;
  const body = parsed.value;
  if (typeof body.website === "string" && body.website.trim()) {
    return errorResponse("The question could not be submitted.", 400);
  }

  const name = cleanText(body.name);
  const email = cleanText(body.email).toLowerCase();
  const category = cleanText(body.category);
  const question = cleanText(body.question);
  if (name.length < 1 || name.length > 80) {
    return errorResponse("Enter a name between 1 and 80 characters.", 400);
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return errorResponse("Enter a valid email address.", 400);
  }
  if (!QUESTION_CATEGORIES.has(category)) {
    return errorResponse("Choose a valid question category.", 400);
  }
  if (question.length < 3 || question.length > MAX_QUESTION_LENGTH) {
    return errorResponse("Enter a question between 3 and 2000 characters.", 400);
  }

  const rate = await checkSubmissionRate(request, env);
  if (!rate.ok) return rate.response;

  const id = crypto.randomUUID();
  const timestamp = new Date().toISOString();
  await env.DB.prepare(
    "INSERT INTO questions (id, name, email, category, question, status, answer_draft, public_answer, created_at, updated_at, published_at) " +
    "VALUES (?, ?, ?, ?, ?, 'pending', '', NULL, ?, ?, NULL)"
  ).bind(id, name, email, category, question, timestamp, timestamp).run();

  if (context && typeof context.waitUntil === "function") {
    context.waitUntil(sendOwnerNotification(id, request, env));
  }
  return jsonResponse({ ok: true, id: id }, 201);
}

async function sendOwnerNotification(questionId, request, env) {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL || !env.OWNER_EMAIL) return;
  const dashboardUrl = new URL("/admin/", request.url).href;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + env.RESEND_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: env.RESEND_FROM_EMAIL,
        to: [env.OWNER_EMAIL],
        subject: "A new Ask Jeno question is waiting",
        text: "A visitor submitted question " + questionId +
          ". Review it privately in the Ask Jeno dashboard: " + dashboardUrl
      })
    });
    if (!response.ok) {
      console.error("Ask Jeno notification provider returned HTTP " + response.status + ".");
    }
  } catch (error) {
    console.error("Ask Jeno notification delivery failed.", error);
  }
}

async function listAdminQuestions(url, env) {
  const status = url.searchParams.get("status") || "pending";
  const search = (url.searchParams.get("q") || "").trim().slice(0, 100);
  const page = safePage(url.searchParams.get("page"));
  if (!["all", "pending", "answered", "archived"].includes(status)) {
    return errorResponse("Choose a valid question status.", 400);
  }

  const conditions = [];
  const params = [];
  if (status !== "all") {
    conditions.push("status = ?");
    params.push(status);
  }
  if (search) {
    const pattern = likePattern(search);
    conditions.push("(name LIKE ? ESCAPE '!' OR email LIKE ? ESCAPE '!' OR question LIKE ? ESCAPE '!')");
    params.push(pattern, pattern, pattern);
  }
  params.push(ADMIN_PAGE_SIZE + 1, (page - 1) * ADMIN_PAGE_SIZE);

  const result = await env.DB.prepare(
    "SELECT id, name, email, category, status, created_at FROM questions " +
    (conditions.length ? "WHERE " + conditions.join(" AND ") + " " : "") +
    "ORDER BY created_at DESC LIMIT ? OFFSET ?"
  ).bind(...params).all();
  const rows = result.results || [];
  return jsonResponse({
    items: rows.slice(0, ADMIN_PAGE_SIZE),
    page: page,
    hasMore: rows.length > ADMIN_PAGE_SIZE
  }, 200);
}

async function getAdminQuestion(id, env) {
  const row = await env.DB.prepare(
    "SELECT id, name, email, category, question, status, answer_draft, public_answer, created_at, updated_at, published_at " +
    "FROM questions WHERE id = ?"
  ).bind(id).first();
  if (!row) return errorResponse("Question not found.", 404);
  return jsonResponse(row, 200);
}

async function updateAdminQuestion(request, id, env) {
  if (!sameOriginRequest(request)) return errorResponse("This request could not be verified.", 403);
  const parsed = await readJsonBody(request);
  if (parsed.response) return parsed.response;
  const body = parsed.value;
  const action = body.action;
  const timestamp = new Date().toISOString();

  if (action === "save") {
    const answer = cleanText(body.answer);
    if (answer.length > MAX_ANSWER_LENGTH) {
      return errorResponse("Replies must be 5000 characters or fewer.", 400);
    }
    const result = await env.DB.prepare(
      "UPDATE questions SET answer_draft = ?, updated_at = ? WHERE id = ?"
    ).bind(answer, timestamp, id).run();
    if (!result.meta || result.meta.changes === 0) return errorResponse("Question not found.", 404);
  } else if (action === "publish") {
    const answer = cleanText(body.answer);
    if (answer.length < 1 || answer.length > MAX_ANSWER_LENGTH) {
      return errorResponse("Write a reply of 1 to 5000 characters before publishing.", 400);
    }
    const result = await env.DB.prepare(
      "UPDATE questions SET answer_draft = ?, public_answer = ?, status = 'answered', published_at = ?, updated_at = ? " +
      "WHERE id = ?"
    ).bind(answer, answer, timestamp, timestamp, id).run();
    if (!result.meta || result.meta.changes === 0) return errorResponse("Question not found.", 404);
  } else if (action === "private") {
    const result = await env.DB.prepare(
      "UPDATE questions SET answer_draft = CASE WHEN answer_draft = '' THEN COALESCE(public_answer, '') ELSE answer_draft END, " +
      "public_answer = NULL, published_at = NULL, status = 'pending', updated_at = ? WHERE id = ?"
    ).bind(timestamp, id).run();
    if (!result.meta || result.meta.changes === 0) return errorResponse("Question not found.", 404);
  } else if (action === "archive") {
    const result = await env.DB.prepare(
      "UPDATE questions SET answer_draft = CASE WHEN answer_draft = '' THEN COALESCE(public_answer, '') ELSE answer_draft END, " +
      "public_answer = NULL, published_at = NULL, status = 'archived', updated_at = ? WHERE id = ?"
    ).bind(timestamp, id).run();
    if (!result.meta || result.meta.changes === 0) return errorResponse("Question not found.", 404);
  } else if (action === "restore") {
    const result = await env.DB.prepare(
      "UPDATE questions SET public_answer = NULL, published_at = NULL, status = 'pending', updated_at = ? WHERE id = ?"
    ).bind(timestamp, id).run();
    if (!result.meta || result.meta.changes === 0) return errorResponse("Question not found.", 404);
  } else {
    return errorResponse("Choose a supported question action.", 400);
  }

  return jsonResponse({ ok: true }, 200);
}

async function deleteAdminQuestion(id, env) {
  const result = await env.DB.prepare("DELETE FROM questions WHERE id = ?").bind(id).run();
  if (!result.meta || result.meta.changes === 0) return errorResponse("Question not found.", 404);
  return jsonResponse({ ok: true }, 200);
}

async function handleAdminApi(request, url, env) {
  if (!env.DB) return errorResponse("The question database is not configured.", 503);
  if (url.pathname === "/api/admin/questions") {
    if (request.method !== "GET") return errorResponse("Method not allowed.", 405, { Allow: "GET" });
    return listAdminQuestions(url, env);
  }

  const match = url.pathname.match(/^\/api\/admin\/questions\/([0-9a-f-]{36})$/i);
  if (!match) return errorResponse("Not found.", 404);
  const id = match[1];
  if (request.method === "GET") return getAdminQuestion(id, env);
  if (request.method === "PATCH") return updateAdminQuestion(request, id, env);
  if (request.method === "DELETE") {
    if (!sameOriginRequest(request)) return errorResponse("This request could not be verified.", 403);
    return deleteAdminQuestion(id, env);
  }
  return errorResponse("Method not allowed.", 405, { Allow: "GET, PATCH, DELETE" });
}

async function serveProtectedAdminAsset(request, url, env) {
  if (!env.ASSETS) return errorResponse("The website assets are not configured.", 503);
  if (url.pathname === "/admin") {
    return new Response(null, {
      status: 308,
      headers: { Location: new URL("/admin/", request.url).href, "Cache-Control": "no-store" }
    });
  }
  const assetUrl = new URL(url.pathname === "/admin/" ? "/admin/index.html" : url.pathname, request.url);
  const assetResponse = await env.ASSETS.fetch(new Request(assetUrl, request));
  return withSecurityHeaders(assetResponse, "private, no-store");
}

async function routeRequest(request, env, context) {
  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/admin/") || url.pathname === "/api/admin/questions") {
    const auth = await authorizeOwner(request, env);
    if (!auth.ok) return auth.response;
    return handleAdminApi(request, url, env);
  }
  if (url.pathname.startsWith("/admin")) {
    const auth = await authorizeOwner(request, env);
    if (!auth.ok) return auth.response;
    return serveProtectedAdminAsset(request, url, env);
  }
  if (url.pathname === "/api/questions") {
    if (request.method === "POST" && ASK_JENO_MAINTENANCE_MODE) {
      return errorResponse(ASK_JENO_MAINTENANCE_MESSAGE, 503);
    }
    if (!env.DB) return errorResponse("Published questions are temporarily unavailable.", 503);
    if (request.method === "GET") return listPublicQuestions(url, env);
    if (request.method === "POST") return submitQuestion(request, env, context);
    return errorResponse("Method not allowed.", 405, { Allow: "GET, POST" });
  }
  if (url.pathname.startsWith("/api/")) return errorResponse("Not found.", 404);
  if (!env.ASSETS) return errorResponse("The website assets are not configured.", 503);
  return env.ASSETS.fetch(request);
}

export default {
  async fetch(request, env, context) {
    try {
      return await routeRequest(request, env, context);
    } catch (error) {
      console.error("Ask Jeno request failed.", error);
      return errorResponse("The request could not be completed. Please try again later.", 500);
    }
  }
};
