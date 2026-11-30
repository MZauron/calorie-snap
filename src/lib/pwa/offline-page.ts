// The page the service worker shows when the app can't be reached (T21). One self-contained file (no scripts, fonts or images),
// so it works with nothing else saved. The same for everyone: nothing personal in it. Colours: globals.css.
import { enCA } from "@/lib/i18n/en-CA";

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function offlinePage(): string {
  const t = enCA.offline;
  // "Try again" links to the address that was asked for (the page is shown in its place), so it loads that page again.
  return `<!doctype html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#1F6B47">
<title>${escape(enCA.app.name)}</title>
<style>
body{margin:0;background:#f3f2ec;color:#121a15;font:16px/1.5 system-ui,-apple-system,sans-serif}
main{box-sizing:border-box;min-height:100vh;min-height:100dvh;max-width:28rem;margin:auto;padding:40px 20px;display:flex;flex-direction:column;justify-content:center;gap:16px}
h1{margin:0;font-size:30px;line-height:1.2}
p{margin:0;color:#5f6b63}
a{display:flex;align-items:center;justify-content:center;height:52px;border-radius:14px;background:#1f6b47;color:#fff;font-weight:600;text-decoration:none}
a:focus-visible{outline:2px solid #1f6b47;outline-offset:2px}
</style>
</head>
<body><main>
<h1>${escape(t.title)}</h1>
<p>${escape(t.body)}</p>
<a href="">${escape(t.retry)}</a>
</main></body>
</html>
`;
}
