import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
if (!existsSync(".env"))
  writeFileSync(
    ".env",
    readFileSync(".env.example", "utf8")
      .replaceAll("local-password", randomBytes(20).toString("hex"))
      .replace("replace-with-32-random-bytes", randomBytes(32).toString("hex")),
    { flag: "wx" },
  );
