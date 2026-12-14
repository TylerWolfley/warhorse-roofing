// Run from the repository root with Node 20 or later.
process.argv.push("--check");
await import("./sync.mjs");
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";
const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const origin = "https://warhorse-roofing.com/";
const read = path => readFileSync(join(dist, path), "utf8");
const files = readdirSync(dist, {recursive:true}).map(p=>p.replaceAll("\\","/"));
let references = 0;
function checkLink(path, link) {
  const url = new URL(link, new URL(path, origin));
  if (["tel:", "mailto:"].includes(url.protocol)) return;
  assert.equal(url.origin + "/", origin, link);
  const target = url.pathname.slice(1) + (url.pathname.endsWith("/") ? "index.html" : "");
  assert(existsSync(join(dist, target)), path + " -> " + link);
  if (url.hash) assert(read(target).includes('id="' + decodeURIComponent(url.hash.slice(1)) + '"'), path + " -> " + link);
  references++;
}
for (const path of files) {
  if (path.endsWith(".js")) new Script(read(path), {filename:path});
  if (path.endsWith(".css")) {
    const css = read(path);
    assert.equal(css.split("{").length, css.split("}").length, path);
    for (const [,url] of css.matchAll(/url\("([^"]+)"\)/g)) checkLink(path, url);
  }
  if (!path.endsWith(".html")) continue;
  const source = read(path);
  const ids = Array.from(source.matchAll(/\sid="([^"]+)"/g), m=>m[1]);
  assert.equal(new Set(ids).size, ids.length, path + " duplicate ID");
  for (const [,value] of source.matchAll(/(?:aria-labelledby|aria-describedby|aria-controls|for)="([^"]+)"/g)) {
    for (const id of value.split(" ")) assert(ids.includes(id), path + " missing " + id);
  }
  for (const [,url] of source.matchAll(/(?:href|src|content="0; url)="?([^"]+)"/g)) checkLink(path,url);
  const actions = Array.from(source.matchAll(/\saction="([^"]+)"/g), m => m[1]);
  if (path === "contact/index.html") {
    assert.deepEqual(actions, ["https://formspree.io/f/mzeryjkl"], "Unexpected quote destination");
    assert.match(source, /<form [^>]*id="estimate-request"[^>]*action="[^"]+"[^>]*method="post"/i);
    for (const key of ["name", "location", "roof_type", "message", "phone", "email"]) {
      assert(source.includes('name="' + key + '"'), "Missing quote field " + key);
    }
    assert(source.includes("<option>Not sure</option>"));
    assert(!source.includes('type="file"'), "Use email for photos");
    assert(source.includes('id="photo-email" href="mailto:'), "Missing photo email link");
    for (const [,id] of read("estimate.js").matchAll(/byId\("([^"]+)"\)/g)) {
      assert(ids.includes(id), "Missing quote control " + id);
    }
  } else {
    for (const url of actions) checkLink(path, url);
  }
  for (const [,set] of source.matchAll(/srcset="([^"]+)"/g)) {
    for (const item of set.split(",")) checkLink(path,item.trim().split(/\s/)[0]);
  }
  for (const [image] of source.matchAll(/<img [^>]*>/g)) {
    for (const key of ["alt","width","height"]) assert(image.includes(" "+key+'="'),path + " missing " + key);
  }
  if (!source.includes("<main ")) continue;
  assert.equal(source.match(/<h1[ >]/g)?.length,1,path);
  assert(source.includes("Request a quote") && source.includes('href="tel:'),path + " missing contact actions");
}
for (const [,url] of read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)) checkLink("sitemap.xml", url);
console.log("Verified", references, "references, static contact details, asset versions, IDs, image metadata and script syntax.");
