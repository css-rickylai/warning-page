/**
 * External Link Warning / Redirect Worker
 * -----------------------------------------
 * Usage:  https://your-worker-domain/?url=<destination>
 *
 * - Reads the `url` query param as the redirect destination.
 * - No domain allowlist: any http/https URL is accepted (by design).
 * - Renders a warning page showing the full destination URL (escaped).
 * - User must click "Continue" to proceed — no auto-redirect.
 * - Missing/malformed `url` param shows an error state instead of a blank page.
 */

const PAGE_TITLE = "You're leaving this site";
const SITE_NAME = "css1983.com"; // change to whatever domain/brand you want shown

export default {
  async fetch(request) {
    const requestUrl = new URL(request.url);
    const rawTarget = requestUrl.searchParams.get("url");

    // --- Validate the destination ---
    let destination = null;
    let error = null;

    if (!rawTarget) {
      error = "No destination URL was provided.";
    } else {
      try {
        const decoded = decodeURIComponent(rawTarget);
        const parsed = new URL(decoded); // throws if not a valid absolute URL
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          error = "Only http/https destinations are allowed.";
        } else {
          destination = parsed.toString();
        }
      } catch (e) {
        error = "The destination URL is malformed.";
      }
    }

    const html = renderPage({ destination, error });

    return new Response(html, {
      status: error ? 400 : 200,
      headers: {
        "content-type": "text/html; charset=UTF-8",
        // Don't let this page get cached with someone else's destination baked in
        "cache-control": "no-store",
      },
    });
  },
};

/** Escape a string for safe insertion into HTML text/attribute context. */
function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderPage({ destination, error }) {
  const safeDestination = destination ? escapeHtml(destination) : "";

  const bodyContent = error
    ? `
      <div class="icon icon-error">&#9888;</div>
      <h1>Something's not right</h1>
      <p class="message">${escapeHtml(error)}</p>
      <a class="btn btn-secondary" href="/">Go back</a>
    `
    : `
      <div class="icon icon-warning">&#8594;</div>
      <h1>${PAGE_TITLE}</h1>
      <p class="message">
        You're about to be redirected away from <strong>${escapeHtml(SITE_NAME)}</strong> to:
      </p>
      <div class="url-box">${safeDestination}</div>
      <p class="submessage">
        Please make sure you trust this destination before continuing.
      </p>
      <div class="actions">
        <a class="btn btn-primary" href="${safeDestination}" rel="noopener noreferrer">Continue</a>
        <a class="btn btn-secondary" href="javascript:history.back()">Cancel</a>
      </div>
    `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="robots" content="noindex, nofollow" />
<title>${PAGE_TITLE}</title>
<style>
  :root {
    --bg: #0f1115;
    --card-bg: #ffffff;
    --text: #1a1a1a;
    --muted: #6b7280;
    --accent: #2563eb;
    --accent-hover: #1d4ed8;
    --danger: #dc2626;
    --border: #e5e7eb;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--bg);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    padding: 24px;
  }
  .card {
    background: var(--card-bg);
    border-radius: 16px;
    max-width: 480px;
    width: 100%;
    padding: 40px 32px;
    text-align: center;
    box-shadow: 0 20px 60px rgba(0,0,0,0.35);
  }
  .icon {
    font-size: 40px;
    margin-bottom: 8px;
  }
  .icon-warning { color: var(--accent); }
  .icon-error { color: var(--danger); }
  h1 {
    font-size: 22px;
    margin: 8px 0 16px;
    color: var(--text);
  }
  .message {
    color: var(--text);
    font-size: 15px;
    line-height: 1.5;
    margin: 0 0 16px;
  }
  .submessage {
    color: var(--muted);
    font-size: 13px;
    margin: 0 0 24px;
  }
  .url-box {
    background: #f3f4f6;
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 12px 16px;
    font-size: 13px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    color: var(--text);
    word-break: break-all;
    margin-bottom: 24px;
  }
  .actions {
    display: flex;
    gap: 12px;
    justify-content: center;
    flex-wrap: wrap;
  }
  .btn {
    display: inline-block;
    padding: 12px 24px;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
    transition: background 0.15s ease;
  }
  .btn-primary {
    background: var(--accent);
    color: #fff;
  }
  .btn-primary:hover { background: var(--accent-hover); }
  .btn-secondary {
    background: transparent;
    color: var(--muted);
    border: 1px solid var(--border);
  }
  .btn-secondary:hover { background: #f3f4f6; }
</style>
</head>
<body>
  <div class="card">
    ${bodyContent}
  </div>
</body>
</html>`;
}
