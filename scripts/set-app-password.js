import { randomBytes, scryptSync } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

function readHidden(prompt) {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
    throw new Error("Run this command in an interactive terminal.");
  }

  return new Promise((resolve, reject) => {
    let value = "";
    process.stdout.write(prompt);
    process.stdin.setRawMode(true);
    process.stdin.resume();

    function finish(error) {
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdin.removeListener("data", onData);
      process.stdout.write("\n");
      if (error) reject(error);
      else resolve(value);
    }

    function onData(buffer) {
      for (const character of buffer.toString("utf8")) {
        if (character === "\u0003") {
          finish(new Error("Password update cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
        } else if (character >= " ") {
          value += character;
        }
      }
    }

    process.stdin.on("data", onData);
  });
}

try {
  const password = await readHidden("New app password (input hidden): ");
  const confirmation = await readHidden("Confirm new app password (input hidden): ");
  if (password.length < 14) throw new Error("Choose a password with at least 14 characters.");
  if (password !== confirmation) throw new Error("The passwords did not match.");

  const envPath = path.resolve(".env.local");
  const source = fs.readFileSync(envPath, "utf8");
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  const lines = source.split(/\r?\n/);
  const matchingLines = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (/^\s*APP_PASSWORD_HASH\s*=/.test(lines[index])) matchingLines.push(index);
  }
  if (matchingLines.length !== 1) {
    throw new Error("Expected exactly one APP_PASSWORD_HASH entry in .env.local.");
  }

  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  lines[matchingLines[0]] = `APP_PASSWORD_HASH=${salt}:${hash}`;
  fs.writeFileSync(envPath, lines.join(newline), "utf8");
  console.log("App password hash updated in .env.local. The password itself was not displayed.");
} catch (error) {
  console.error(error instanceof Error ? error.message : "Unable to update app password.");
  process.exitCode = 1;
}
