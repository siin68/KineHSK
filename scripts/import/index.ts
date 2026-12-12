import "dotenv/config";
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { db } from "../../src/server/repositories/db";
import { stage, runBatch } from "../../src/server/services/imports";
async function run() {
  const { values: v } = parseArgs({
    options: {
      file: { type: "string" },
      source: { type: "string" },
      actor: { type: "string" },
      license: { type: "string" },
      revision: { type: "string" },
      attribution: { type: "string" },
      "batch-id": { type: "string" },
      "dry-run": { type: "boolean" },
      rollback: { type: "boolean" },
    },
  });
  if (!v.actor) throw Error("Cần --actor với email quản trị hoặc biên tập.");
  const actor = await db.user.findUniqueOrThrow({
    where: { email: v.actor.toLowerCase() },
    select: { id: true, role: true, guest: true },
  });
  if (v["batch-id"]) {
    if (v["dry-run"]) throw Error("Không kết hợp --batch-id và --dry-run.");
    console.log(
      await runBatch(actor, v["batch-id"], v.rollback ? "rollback" : "commit"),
    );
    return;
  }
  if (!v.file || !v["dry-run"] || !v.file.match(/\.(csv|json)$/i))
    throw Error("Cần --dry-run và --file CSV hoặc JSON để kiểm tra trước.");
  const result = await stage(actor, {
    file: await readFile(v.file, "utf8"),
    mime: v.file.endsWith(".csv") ? "text/csv" : "application/json",
    source: {
      url: v.source,
      license: v.license,
      revision: v.revision,
      attribution: v.attribution,
    },
  });
  console.log(JSON.stringify(result, null, 2));
  if (result.rejected) process.exitCode = 1;
}
run()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
