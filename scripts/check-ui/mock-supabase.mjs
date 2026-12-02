// A stand-in for Supabase on this computer, for the look check: answers the website's read queries
// from the made-up data in fixtures.mjs and serves placeholder pictures. It never forwards
// anything, so the check can't reach the real database. Writes are refused.

import http from "node:http";
import { tables } from "./fixtures.mjs";

const PALETTE = ["#e6b8ae", "#9fb4bf", "#ddaa3a", "#ee9a78", "#a9d3cf"];

function picture(name) {
  const hue = PALETTE[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % PALETTE.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="${hue}"/><circle cx="400" cy="300" r="160" fill="#fff" opacity=".5"/></svg>`;
}

// PostgREST filters the website uses: eq, is, gte, lte, plus order=col.asc,col2.desc.
function query(rows, params) {
  let out = rows;
  for (const [key, raw] of params) {
    if (["select", "order", "limit", "offset"].includes(key)) continue;
    const [op, ...rest] = raw.split(".");
    const value = rest.join(".");
    out = out.filter((row) => {
      const v = row[key];
      if (op === "eq") return String(v) === value;
      if (op === "is") return value === "null" ? v == null : String(v) === value;
      if (op === "gte") return v >= value;
      if (op === "lte") return v <= value;
      return true;
    });
  }
  const order = params.get("order");
  if (order) {
    const keys = order.split(",").map((o) => o.split("."));
    out = [...out].sort((a, b) => {
      for (const [col, dir] of keys) {
        if (a[col] === b[col]) continue;
        const c = a[col] < b[col] ? -1 : 1;
        return dir === "desc" ? -c : c;
      }
      return 0;
    });
  }
  return out;
}

export function startMock(port) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (req.method === "OPTIONS") return res.writeHead(204, cors).end();

    const rest = url.pathname.match(/^\/rest\/v1\/(\w+)$/);
    if (rest && req.method === "GET") {
      // Like PostgREST: spaces in select are a parse error (supabase-js strips them; plain fetch must too).
      if (/\s/.test(url.searchParams.get("select") ?? "")) {
        return res.writeHead(400, { "content-type": "application/json", ...cors }).end(JSON.stringify({ code: "PGRST100", message: "failed to parse select parameter" }));
      }
      const rows = tables[rest[1]];
      if (!rows) return res.writeHead(404, { "content-type": "application/json", ...cors }).end(JSON.stringify({ message: `relation "${rest[1]}" does not exist` }));
      return res.writeHead(200, { "content-type": "application/json", ...cors }).end(JSON.stringify(query(rows, url.searchParams)));
    }
    // Version checks (src/lib/serverStatus.ts): the database and save-recipe are up to date.
    if (url.pathname === "/rest/v1/rpc/schema_version") return res.writeHead(200, { "content-type": "application/json", ...cors }).end("7");
    if (url.pathname === "/functions/v1/save-recipe" && req.method === "GET") return res.writeHead(200, { "content-type": "application/json", ...cors }).end('{"version":7}');
    const file = url.pathname.match(/^\/storage\/v1\/object\/public\/\w+\/(.+)$/);
    if (file) return res.writeHead(200, { "content-type": "image/svg+xml", "cache-control": "no-store", ...cors }).end(picture(file[1]));

    // Saving, uploads and anything else: refused, so nothing pretends to work.
    res.writeHead(403, { "content-type": "application/json", ...cors }).end(JSON.stringify({ error: "The look check doesn't save anything." }));
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}
