import { Readable } from "node:stream";
import { mkdir, writeFile } from "node:fs/promises";
import { parse } from "csv-parse";
import { convert } from "pinyin-pro";
import { z } from "zod";
import { db, lock, json, type Tx } from "@/server/repositories/db";
import { id } from "@/lib/validation";
import { nfc, searchable, vietnamese } from "@/lib/normalization";
import { check, digest, permit, type Actor } from "./security";
import { phrase } from "@/features/lesson/model";
export const sourceInput = z.object({
  url: z.url({ protocol: /^https$/ }),
  license: z.enum(["CC0-1.0", "CC-BY-4.0", "KineHSK"]),
  revision: id,
  attribution: z.string().min(1).max(300),
});
export const rowSchema = z.object({
  simplified: z
    .string()
    .trim()
    .regex(/^\p{Script=Han}{1,32}$/u),
  traditional: z
    .string()
    .regex(/^\p{Script=Han}{1,32}$/u)
    .optional(),
  pinyin: id.transform(nfc),
  meaningVi: id.transform((x) => x.normalize("NFC")),
  pos: id,
  tag: id,
  examples: z.array(phrase).max(20).default([]),
});
export const upload = z.object({
  file: z.string().min(1).max(1500000),
  mime: z.enum(["text/csv", "application/json"]),
  source: sourceInput,
  mapping: z.record(z.string(), id).default({}),
});
export async function parseRows(input: z.infer<typeof upload>) {
  const rows: z.infer<typeof rowSchema>[] = [],
    errors: { row: number; message: string }[] = [],
    seen = new Set<string>();
  let row = input.mime === "text/csv" ? 1 : 0;
  function add(raw: unknown) {
    row++;
    const fields = z.record(z.string(), z.unknown()).safeParse(raw);
    if (!fields.success) {
      errors.push({ row, message: "Cần một bản ghi." });
      return;
    }
    const obj = fields.data;
    for (const [to, from] of Object.entries(input.mapping))
      if (Object.hasOwn(rowSchema.shape, to)) obj[to] = obj[from];
    const record = rowSchema.safeParse(obj);
    if (!record.success) {
      errors.push({
        row,
        message:
          "Kiểm tra " +
          record.error.issues.map((i) => i.path.join(".")).join(", "),
      });
      return;
    }
    const w = record.data,
      key = [
        w.simplified,
        w.traditional ?? w.simplified,
        w.pinyin,
        w.meaningVi,
      ].join("|");
    if (!seen.has(key)) rows.push(w);
    seen.add(key);
  }
  try {
    if (input.mime === "text/csv") {
      const parser = Readable.from([input.file]).pipe(
        parse({
          columns: true,
          bom: true,
          trim: true,
          skip_empty_lines: true,
          max_record_size: 24000,
        }),
      );
      for await (const obj of parser) add(obj);
    } else {
      const raw = JSON.parse(input.file);
      const records = Array.isArray(raw)
        ? raw
        : z
            .object({
              schemaVersion: z.literal(1),
              sourceKey: id,
              standardVersion: id,
              records: z.array(z.record(z.string(), z.unknown())),
            })
            .parse(raw).records;
      for (const r of records) {
        if (Array.isArray(r?.senses))
          for (const s of r.senses) add({ ...r, ...s });
        else add(r);
      }
    }
  } catch (error) {
    const line =
      error instanceof Error && "lines" in error
        ? Number(error.lines)
        : row + 1;
    errors.push({
      row: line,
      message: "Cấu trúc tệp hoặc số cột không hợp lệ.",
    });
  }
  check(rows.length <= 2000, 400, "Tối đa 2.000 nghĩa mỗi đợt.");
  if (!rows.length && !errors.length)
    errors.push({ row: 1, message: "Tệp không có bản ghi." });
  return {
    rows,
    errors,
    skipped: Math.max(
      0,
      row - (input.mime === "text/csv" ? 1 : 0) - rows.length - errors.length,
    ),
  };
}
export const storage = {
  async snapshot(checksum: string, content: string) {
    check(
      !process.env.STORAGE_DRIVER || process.env.STORAGE_DRIVER === "local",
      400,
      "Chưa hỗ trợ kho lưu trữ này.",
    );
    await mkdir(".storage", { recursive: true });
    await writeFile(".storage/" + checksum, content, { flag: "wx" }).catch(
      (e) => {
        if (e.code !== "EEXIST") throw e;
      },
    );
  },
};
export async function stage(actor: Actor, raw: unknown) {
  permit(actor, ["ADMIN", "EDITOR"]);
  const input = upload.parse(raw);
  check(Buffer.byteLength(input.file) <= 1500000, 400, "Tối đa 1,5 MB.");
  const checksum = digest(input.file);
  const { rows, errors, skipped } = await parseRows(input);
  await storage.snapshot(checksum, input.file);
  const existing = await db.wordSense.findMany({
    where: { word: { simplified: { in: rows.map((x) => x.simplified) } } },
    include: { word: true },
  });
  const fresh = rows.filter(
    (x) =>
      !existing.some(
        (w) =>
          w.word.simplified === x.simplified &&
          w.word.traditional === (x.traditional ?? x.simplified) &&
          w.pinyin === x.pinyin &&
          w.meaningVi === x.meaningVi,
      ),
  );
  const source = await db.contentSource.upsert({
    where: { checksum },
    create: { ...input.source, checksum },
    update: {},
  });
  check(
    Object.entries(input.source).every(
      ([key, v]) => v === source[key as keyof typeof source],
    ),
    409,
    "Tệp này đã đăng ký với thông tin nguồn khác.",
  );
  const batch = await db.$transaction(async (tx) => {
    await lock(tx, "imports");
    const old = await tx.importBatch.findUnique({
      where: { checksum },
      include: { errors: true },
    });
    if (!old)
      return tx.importBatch.create({
        data: {
          checksum,
          sourceId: source.id,
          records: json(fresh),
          status: "STAGED",
          errors: { create: errors },
        },
        include: { errors: true },
      });
    if (old.status !== "STAGED") return old;
    if (!old.errors.length) {
      check(
        !errors.length &&
          digest(JSON.stringify(z.array(rowSchema).parse(old.records))) ===
            digest(JSON.stringify(fresh)),
        409,
        "Kết quả kiểm tra đã thay đổi. Hãy xuất tệp với cấu trúc mới để lập một đợt nhập khác.",
      );
      return old;
    }
    return tx.importBatch.update({
      where: { id: old.id },
      data: {
        records: json(fresh),
        errors: { deleteMany: {}, create: errors },
      },
      include: { errors: true },
    });
  });
  return {
    id: batch.id,
    status: batch.status,
    checksum,
    inserted: fresh.length,
    updated: 0,
    skipped: skipped + rows.length - fresh.length,
    rejected: errors.length,
    errors: batch.errors,
    preview: fresh.slice(0, 12),
  };
}
export function wordFields(w: z.infer<typeof rowSchema>) {
  return {
    pinyin: w.pinyin,
    meaningVi: w.meaningVi,
    tag: w.tag,
    pos: w.pos,
    pinyinNumbered: convert(w.pinyin, { format: "symbolToNum" }).replaceAll(
      "0",
      "5",
    ),
    normalizedPinyin: searchable(w.pinyin),
    normalizedVi: vietnamese(w.meaningVi),
  };
}
export async function addWord(
  tx: Tx,
  w: z.infer<typeof rowSchema>,
  sourceId: string,
  batchId?: string,
) {
  const { simplified, traditional = simplified, examples } = w;
  const word = await tx.word.upsert({
    where: { simplified_traditional: { simplified, traditional } },
    update: {},
    create: {
      simplified,
      traditional,
      normalizedSearch: simplified + traditional,
    },
  });
  for (const [position, hanzi] of [...simplified].entries()) {
    const character = await tx.character.upsert({
      where: { hanzi },
      update: {},
      create: { hanzi },
    });
    await tx.wordCharacter.upsert({
      where: { wordId_position: { wordId: word.id, position } },
      update: {},
      create: { wordId: word.id, characterId: character.id, position },
    });
  }
  const existing = await tx.wordSense.findUnique({
    where: {
      wordId_pinyin_meaningVi: {
        wordId: word.id,
        pinyin: w.pinyin,
        meaningVi: w.meaningVi,
      },
    },
  });
  if (existing) return null;
  return tx.wordSense.create({
    data: {
      wordId: word.id,
      ...wordFields(w),
      sourceId,
      batchId,
      examples: { create: examples },
    },
  });
}
export function runBatch(actor: Actor, batchId: string, action: string) {
  permit(actor, ["ADMIN"]);
  check(["commit", "rollback"].includes(action), 400);
  return db.$transaction(
    async (tx) => {
      await lock(tx, "imports");
      const batch = await tx.importBatch.findUniqueOrThrow({
        where: { id: batchId },
        include: { errors: true },
      });
      check(!batch.errors.length, 400, "Hãy sửa các dòng lỗi trước khi nhập.");
      const status = action === "commit" ? "IMPORTED" : "ROLLED_BACK";
      if (batch.status === status) return { id: batch.id, status, inserted: 0 };
      let inserted = 0;
      if (action === "commit") {
        check(batch.status === "STAGED", 409, "Đợt nhập đã đóng.");
        for (const row of z.array(rowSchema).parse(batch.records)) {
          const w = await addWord(tx, row, batch.sourceId, batchId);
          if (w) {
            inserted++;
            await tx.revision.create({
              data: {
                entity: "words",
                author: actor.id,
                target: w.id,
                data: json({ ...row, sourceId: batch.sourceId }),
              },
            });
          }
        }
      } else {
        check(batch.status === "IMPORTED", 409, "Đợt chưa nhập.");
        const words = await tx.wordSense.findMany({
          where: { batchId },
          include: { lessons: { take: 1 } },
        });
        check(
          !words.some((w) => w.lessons.length),
          409,
          "Không thể hoàn tác vì có phiên bản bài đã liên kết với từ trong đợt này.",
        );
        await tx.wordSense.updateMany({
          where: { batchId },
          data: { reviewStatus: "ARCHIVED" },
        });
        await tx.revision.updateMany({
          where: { entity: "words", target: { in: words.map((w) => w.id) } },
          data: { status: "ARCHIVED" },
        });
      }
      await tx.importBatch.update({ where: { id: batchId }, data: { status } });
      await tx.auditLog.create({
        data: {
          actor: actor.id,
          action,
          target: batchId,
          diff: { status, inserted },
        },
      });
      return { id: batch.id, status, inserted };
    },
    { timeout: 120000 },
  );
}
