import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../dist/", import.meta.url));
const read = file => readFileSync(root + file, "utf8").replaceAll("\r\n", "\n");
const contact = JSON.parse(readFileSync(new URL("../contact.json", import.meta.url), "utf8"));

function syncPage(html, contact, getFile) {
  const { phone, email } = contact;
  if (!/^\d{10}$/.test(phone) || !/^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]+$/i.test(email)) {
    throw new Error("Check phone and email in contact.json");
  }
  const label = '(' + phone.slice(0,3) + ') ' + phone.slice(3,6) + '-' + phone.slice(6);
  return html
    .replace(/href="tel:[^"]+"/g, 'href="tel:+1' + phone + '"')
    .replace(/href="mailto:[^"]+"/g, 'href="mailto:' + email + '"')
    .replace(/\(\d{3}\) \d{3}-\d{4}/g, label)
    .replace(/((?:src|href)=")((?:\.\.?\/)?)([\w./-]+\.(?:css|js))(?:\?v=[^"]+)?"/g, (_, attr, root, file) => {
      let hash = 2166136261;
      for (const char of getFile(file)) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
      return attr + root + file + '?v=' + (hash >>> 0).toString(16) + '"';
    });
}

for (const page of ["index.html","about/index.html","services/index.html","contact/index.html"]) {
  const original = read(page);
  const updated = syncPage(original, contact, read);
  if (original === updated) continue;
  if (process.argv.includes("--check")) throw new Error("Run node tools/sync.mjs to refresh " + page);
  writeFileSync(root + page, updated);
  console.log("Updated", page);
}
