import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import {
  readTemplates,
  recognize,
  type Stroke,
} from "@/features/dictionary/handwriting";
import { lookupReference } from "@/server/services/cvdict";

const box: Stroke[] = [
  [
    [2, 2],
    [2, 8],
  ],
  [
    [2, 2],
    [8, 2],
    [8, 8],
  ],
  [
    [2, 8],
    [8, 8],
  ],
];
const water: Stroke[] = [
  [
    [5, 1],
    [5, 9],
    [4, 8],
  ],
  [
    [1, 4],
    [4, 4],
    [3, 6],
    [1, 8],
  ],
  [
    [9, 2],
    [6, 5],
  ],
  [
    [5, 4],
    [7, 7],
    [9, 8],
  ],
];
it("gợi ý thay đổi sau từng nét, kể cả viết liền góc hay nhấc bút", () => {
  const glyphs = readTemplates(readFileSync("public/handwriting-v1.bin"));
  expect(new Set(glyphs.map((g) => g.char)).size).toBe(9574);
  expect(recognize(glyphs, [])).toEqual([]);
  const samples: [string, Stroke[]][] = [
    ["口", box],
    [
      "口",
      [
        [
          [2, 2],
          [2, 8],
          [8, 8],
          [8, 2],
          [2, 2],
        ],
      ],
    ],
    [
      "口",
      [
        [
          [2, 2],
          [8, 2],
        ],
        [
          [8, 2],
          [8, 8],
        ],
        [
          [8, 8],
          [2, 8],
        ],
        [
          [2, 8],
          [2, 2],
        ],
      ],
    ],
    ["水", water],
    [
      "日",
      [
        ...box,
        [
          [2, 5],
          [8, 5],
        ],
      ],
    ],
    [
      "木",
      [
        [
          [1, 4],
          [9, 4],
        ],
        [
          [5, 1],
          [5, 9],
        ],
        [
          [5, 4],
          [1, 8],
        ],
        [
          [5, 4],
          [9, 8],
        ],
      ],
    ],
    [
      "人",
      [
        [
          [5, 1],
          [4, 5],
          [1, 9],
        ],
        [
          [5, 4],
          [9, 9],
        ],
      ],
    ],
    [
      "十",
      [
        [
          [1, 5],
          [9, 5],
        ],
        [
          [5, 1],
          [5, 9],
        ],
      ],
    ],
  ];
  for (const [ch, lines] of samples) {
    const scaled = lines.map((line) =>
      line.map(([x, y]) => [x * 20 + 25, y * 20 + 5] as [number, number]),
    );
    const hits = recognize(glyphs, scaled);
    expect(hits.slice(0, 3), ch).toContain(ch);
    expect(new Set(hits).size).toBe(hits.length);
  }
  const partials = water.map((_, i) =>
    recognize(glyphs, water.slice(0, i + 1)).join(""),
  );
  expect(new Set(partials).size).toBe(water.length);
  expect(partials[2]).toContain("水");
  expect(partials.at(-1)?.[0]).toBe("水");
  expect(() => readTemplates(new Uint8Array([1, 2, 3]))).toThrow();
});
it("tra CVDICT theo chữ, Pinyin và nghĩa không dấu, không làm mất âm đọc khác", async () => {
  for (const [q, target] of [
    ["冰箱", "冰箱"],
    ["tu lanh", "冰箱"],
    ["bing1xiang1", "冰箱"],
    ["bīng xiāng", "冰箱"],
    ["圖書館", "图书馆"],
    ["thu vien", "图书馆"],
    ["gongchengshi", "工程师"],
    ["nv3er2", "女儿"],
    ["day chuyen san xuat", "生产线"],
    ["gấu trúc", "熊猫"],
  ]) {
    const data = await lookupReference(q, 1, []);
    expect(data.items[0]?.simplified, q).toBe(target);
  }
  const fridge = await lookupReference("tu lanh", 1, []);
  expect(fridge.items.map((word) => word.simplified)).toContain("雪柜");
  expect(fridge.items.some((word) => word.meaningVi.includes("lãnh đạo"))).toBe(
    false,
  );
  const poly = await lookupReference("好", 1, [
    { word: { simplified: "好" }, pinyin: "hǎo" },
  ]);
  expect(
    poly.items.filter((x) => x.simplified === "好").map((x) => x.pinyin),
  ).toEqual(["hào"]);
  const page1 = await lookupReference("电", 1, []);
  const page2 = await lookupReference("电", 2, []);
  expect(page1.source.entries).toBe(122597);
  expect(page1.items).toHaveLength(10);
  expect(page2.page).toBe(2);
  expect(page1.items).not.toEqual(page2.items);
  expect((await lookupReference("zzzznotaword", 1, [])).total).toBe(0);
});
