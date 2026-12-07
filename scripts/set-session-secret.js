import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const envPath = path.resolve(".env.local");
const source = fs.readFileSync(envPath, "utf8");
const newline = source.includes("\r\n") ? "\r\n" : "\n";
const lines = source.split(/\r?\n/);
const matchingLines = [];
for (let index = 0; index < lines.length; index += 1) {
  if (/^\s*APP_SESSION_SECRET\s*=/.test(lines[index])) matchingLines.push(index);
}

if (matchingLines.length !== 1) {
  console.error("Expected exactly one APP_SESSION_SECRET entry in .env.local.");
  process.exit(1);
}

lines[matchingLines[0]] = `APP_SESSION_SECRET=${randomBytes(32).toString("base64url")}`;
fs.writeFileSync(envPath, lines.join(newline), "utf8");
console.log("APP_SESSION_SECRET regenerated in .env.local. The value was not displayed.");
