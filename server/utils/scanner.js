import axios from "axios";
import * as cheerio from "cheerio";
import dns from "node:dns/promises";
import net from "node:net";

const MAX_PAGES = 12;
const MAX_LINKS = 100;
const TIMEOUT = 9000;
const USER_AGENT = "LinkGuardBot/1.0 (+authorized website link audit)";

function isPrivateIPv4(ip) {
  const p = ip.split(".").map(Number);
  return p[0] === 10 || p[0] === 127 || p[0] === 0 ||
    (p[0] === 169 && p[1] === 254) ||
    (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
    (p[0] === 192 && p[1] === 168) ||
    (p[0] === 100 && p[1] >= 64 && p[1] <= 127) ||
    p[0] >= 224;
}
function isPrivateIPv6(ip) {
  const s = ip.toLowerCase();
  return s === "::1" || s === "::" || s.startsWith("fc") ||
    s.startsWith("fd") || s.startsWith("fe80:") || s.startsWith("::ffff:127.");
}
async function assertPublicUrl(value) {
  let u;
  try { u = new URL(value); } catch { throw new Error("Please enter a valid URL."); }
  if (!["http:", "https:"].includes(u.protocol)) throw new Error("Only HTTP and HTTPS URLs are supported.");
  if (u.username || u.password) throw new Error("URLs containing credentials are not allowed.");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) {
    throw new Error("Local and private network addresses cannot be scanned.");
  }
  const family = net.isIP(host);
  if (family === 4 && isPrivateIPv4(host)) throw new Error("Private network addresses cannot be scanned.");
  if (family === 6 && isPrivateIPv6(host)) throw new Error("Private network addresses cannot be scanned.");
  if (!family) {
    let records;
    try { records = await dns.lookup(host, { all: true }); }
    catch { throw new Error("The website hostname could not be resolved."); }
    if (!records.length || records.some(r => r.family === 4 ? isPrivateIPv4(r.address) : isPrivateIPv6(r.address))) {
      throw new Error("The website resolves to a private or restricted address.");
    }
  }
  return u;
}
async function safeRequest(url, method = "GET") {
  let current = url;
  for (let hop = 0; hop <= 4; hop++) {
    await assertPublicUrl(current);
    try {
      const response = await axios({
        url: current, method, timeout: TIMEOUT, maxRedirects: 0,
        validateStatus: () => true, responseType: method === "GET" ? "text" : "text",
        headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml,*/*;q=0.8" },
        maxContentLength: 2 * 1024 * 1024
      });
      if ([301,302,303,307,308].includes(response.status) && response.headers.location) {
        if (hop === 4) return { response, finalUrl: current };
        current = new URL(response.headers.location, current).href;
        continue;
      }
      return { response, finalUrl: current };
    } catch (err) {
      if (method === "HEAD") return safeRequest(url, "GET");
      throw err;
    }
  }
}
function normalizeLink(href, base) {
  try {
    const u = new URL(href, base);
    if (!["http:", "https:"].includes(u.protocol)) return null;
    u.hash = "";
    return u.href;
  } catch { return null; }
}
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const i = next++;
      if (i >= items.length) break;
      results[i] = await fn(items[i]);
    }
  }));
  return results;
}

export async function scanWebsite(inputUrl) {
  const started = Date.now();
  let start;
  try { start = await assertPublicUrl(inputUrl); }
  catch (e) { throw e; }

  const origin = start.origin;
  const queue = [start.href];
  const visitedPages = new Set();
  const discovered = new Map();

  while (queue.length && visitedPages.size < MAX_PAGES && discovered.size < MAX_LINKS) {
    const pageUrl = queue.shift();
    if (visitedPages.has(pageUrl)) continue;
    visitedPages.add(pageUrl);
    try {
      const { response, finalUrl } = await safeRequest(pageUrl, "GET");
      if (response.status < 200 || response.status >= 400) continue;
      const type = String(response.headers["content-type"] || "");
      if (!type.includes("text/html")) continue;
      const $ = cheerio.load(String(response.data || ""));
      $("a[href]").each((_, el) => {
        if (discovered.size >= MAX_LINKS) return false;
        const href = $(el).attr("href");
        const normalized = normalizeLink(href, finalUrl);
        if (!normalized) return;
        const parsed = new URL(normalized);
        if (!discovered.has(normalized)) discovered.set(normalized, { url: normalized, source: finalUrl });
        if (parsed.origin === origin && !visitedPages.has(normalized) && queue.length < MAX_PAGES * 2) {
          queue.push(normalized);
        }
      });
    } catch {
      // A page that cannot be fetched is skipped; links discovered on other pages are still checked.
    }
  }

  if (!discovered.size) {
    // Include the submitted URL so the user still receives a meaningful check.
    discovered.set(start.href, { url: start.href, source: start.href });
  }

  const checked = await mapLimit([...discovered.values()], 6, async item => {
    try {
      let result = await safeRequest(item.url, "HEAD");
      let status = result.response.status;
      if ([405, 501].includes(status)) {
        result = await safeRequest(item.url, "GET");
        status = result.response.status;
      }
      const ok = status >= 200 && status < 400;
      return {
        url: item.url, source: item.source, status: ok ? "Working" : "Broken",
        statusCode: status, error: ok ? "" : `HTTP ${status}`, checkedAt: new Date()
      };
    } catch (err) {
      const message = err.code === "ECONNABORTED" ? "Request timeout" : (err.code || err.message || "Request failed");
      return {
        url: item.url, source: item.source, status: "Broken",
        statusCode: null, error: String(message).slice(0, 180), checkedAt: new Date()
      };
    }
  });

  const workingLinks = checked.filter(x => x.status === "Working").length;
  const brokenLinks = checked.length - workingLinks;
  return {
    targetUrl: start.href,
    totalLinks: checked.length,
    workingLinks,
    brokenLinks,
    health: checked.length ? Math.round((workingLinks / checked.length) * 1000) / 10 : 100,
    durationSeconds: Math.round((Date.now() - started) / 100) / 10,
    links: checked
  };
}
