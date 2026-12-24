export type ToneNumber = 1 | 2 | 3 | 4 | 5;

export type ToneToken = {
  text: string;
  tone: ToneNumber | null;
};

export type HighlightPart = {
  text: string;
  hit: boolean;
};

export type RadicalInfo = {
  char: string;
  radical: string;
  meaningVi?: string;
};

export const TONE_INFO: Record<
  ToneNumber,
  { label: string; mark: string; contour: string; short: string }
> = {
  1: { label: "Thanh 1", mark: "ˉ", contour: "55", short: "Ngang cao" },
  2: { label: "Thanh 2", mark: "ˊ", contour: "35", short: "Đi lên" },
  3: { label: "Thanh 3", mark: "ˇ", contour: "214", short: "Hạ thấp" },
  4: { label: "Thanh 4", mark: "ˋ", contour: "51", short: "Rơi mạnh" },
  5: { label: "Thanh nhẹ", mark: "·", contour: "·", short: "Ngắn nhẹ" },
};

// WCAG AA (>= 4.5:1) tone palettes for both light and dark cards.
export const TONE_COLORS: Record<
  "light" | "dark",
  Record<ToneNumber, string>
> = {
  light: {
    1: "#B63422",
    2: "#0E6F4E",
    3: "#1D56A3",
    4: "#7B3FA0",
    5: "#566C70",
  },
  dark: {
    1: "#FF9B85",
    2: "#7BE3B8",
    3: "#8EC5FF",
    4: "#D7A7FF",
    5: "#B0C4C8",
  },
};

const TONE_CHAR_MAP: Record<string, ToneNumber> = {
  ā: 1,
  ē: 1,
  ī: 1,
  ō: 1,
  ū: 1,
  ǖ: 1,
  á: 2,
  é: 2,
  í: 2,
  ó: 2,
  ú: 2,
  ǘ: 2,
  ǎ: 3,
  ě: 3,
  ǐ: 3,
  ǒ: 3,
  ǔ: 3,
  ǚ: 3,
  à: 4,
  è: 4,
  ì: 4,
  ò: 4,
  ù: 4,
  ǜ: 4,
};

export function detectSyllableTone(syllable: string): ToneNumber | null {
  let hasLetter = false;
  for (const ch of syllable.toLowerCase()) {
    const tone = TONE_CHAR_MAP[ch];
    if (tone) return tone;
    if ((ch >= "a" && ch <= "z") || ch === "ü") hasLetter = true;
  }
  return hasLetter ? 5 : null;
}

export function parseToneSyllables(pinyin: string): ToneToken[] {
  if (!pinyin) return [];
  const pieces = pinyin.split(/(\s+)/);
  return pieces
    .filter((piece) => piece.length > 0)
    .map((text) => ({
      text,
      tone: /^\s+$/.test(text) ? null : detectSyllableTone(text),
    }));
}

export function splitHighlight(
  sentence: string,
  target: string,
): HighlightPart[] {
  const needle = target.trim();
  if (!sentence || !needle || !sentence.includes(needle)) {
    return sentence ? [{ text: sentence, hit: false }] : [];
  }
  const out: HighlightPart[] = [];
  let cursor = 0;
  while (cursor < sentence.length) {
    const idx = sentence.indexOf(needle, cursor);
    if (idx === -1) {
      out.push({ text: sentence.slice(cursor), hit: false });
      break;
    }
    if (idx > cursor) {
      out.push({ text: sentence.slice(cursor, idx), hit: false });
    }
    out.push({ text: needle, hit: true });
    cursor = idx + needle.length;
  }
  return out;
}

// Common Kangxi radicals with concise Vietnamese meanings for instant visual cues.
export const RADICAL_VI: Record<string, string> = {
  一: "một",
  丨: "nét sổ",
  丶: "chấm",
  丿: "nét phẩy",
  乙: "uốn cong",
  亅: "móc",
  二: "hai",
  亠: "đầu/nắp",
  人: "người",
  儿: "đứa trẻ",
  入: "vào",
  八: "tám/chia",
  冂: "vùng xa",
  冖: "che phủ",
  冫: "băng lạnh",
  几: "bàn nhỏ",
  凵: "hố mở",
  刀: "dao",
  力: "sức lực",
  勹: "bao bọc",
  匕: "thìa",
  匸: "che giấu",
  十: "mười",
  卜: "bói",
  卩: "đốt tre/ấn",
  厂: "xưởng/vách",
  厶: "riêng tư",
  又: "bàn tay/lại",
  口: "miệng",
  囗: "vây quanh",
  土: "đất",
  士: "kẻ sĩ",
  夂: "đi chậm",
  夊: "đi chậm",
  夕: "buổi tối",
  大: "lớn",
  女: "nữ",
  子: "con trẻ",
  宀: "mái nhà",
  寸: "tấc/tay",
  小: "nhỏ",
  尤: "khập khiễng",
  尸: "thân thể",
  山: "núi",
  巛: "sông",
  工: "công việc",
  己: "bản thân",
  巾: "khăn vải",
  干: "khô/can",
  幺: "nhỏ bé",
  广: "nhà rộng",
  廴: "bước dài",
  廾: "chắp tay",
  弋: "bắn",
  弓: "cây cung",
  彐: "đầu nhím",
  彡: "lông/vẽ",
  彳: "bước chân",
  心: "tim/lòng",
  戈: "cái qua",
  户: "cánh cửa",
  手: "bàn tay",
  支: "cành/chi",
  攴: "đánh khẽ",
  文: "văn tự",
  斗: "cái đấu",
  斤: "cân/rìu",
  方: "phương hướng",
  无: "không",
  日: "mặt trời",
  曰: "nói rằng",
  月: "mặt trăng",
  木: "cây gỗ",
  欠: "thiếu/ngáp",
  止: "dừng lại",
  歹: "xấu/chết",
  殳: "gậy dài",
  毋: "chớ/không",
  比: "so sánh",
  毛: "lông",
  氏: "họ tộc",
  气: "khí hơi",
  水: "nước",
  火: "lửa",
  爪: "móng vuốt",
  父: "cha",
  爻: "hào quẻ",
  片: "mảnh/tấm",
  牙: "răng nanh",
  牛: "trâu bò",
  犬: "chó",
  玄: "huyền bí",
  玉: "ngọc",
  瓜: "dưa",
  瓦: "ngói",
  甘: "ngọt",
  生: "sinh sống",
  用: "dùng",
  田: "ruộng",
  疋: "tấm vải",
  疒: "bệnh tật",
  癶: "bước lên",
  白: "trắng",
  皮: "da",
  皿: "bát đĩa",
  目: "mắt",
  矛: "cây giáo",
  矢: "mũi tên",
  石: "đá",
  示: "chỉ bảo",
  禸: "dấu chân",
  禾: "cây lúa",
  穴: "hang động",
  立: "đứng",
  竹: "cây tre",
  米: "gạo",
  糸: "sợi tơ",
  纟: "sợi tơ",
  缶: "vò gốm",
  网: "lưới",
  羊: "cừu/dê",
  羽: "lông vũ",
  老: "già",
  而: "mà/râu",
  耒: "cày",
  耳: "tai",
  聿: "bút lông",
  肉: "thịt/cơ thể",
  臣: "bề tôi",
  自: "tự/mũi",
  至: "đến",
  臼: "cối giã",
  舌: "lưỡi",
  舛: "trái ngược",
  舟: "thuyền",
  艮: "dừng/cứng",
  色: "màu sắc",
  艸: "cỏ cây",
  虍: "hổ",
  虫: "côn trùng",
  血: "máu",
  行: "đi lại",
  衣: "áo quần",
  襾: "che đậy",
  见: "nhìn thấy",
  見: "nhìn thấy",
  角: "sừng/góc",
  言: "lời nói",
  讠: "lời nói",
  谷: "thung lũng",
  豆: "hạt đậu",
  豕: "heo",
  豸: "thú",
  贝: "tiền/vỏ sò",
  貝: "tiền/vỏ sò",
  赤: "đỏ",
  走: "đi/chạy",
  足: "bàn chân",
  身: "thân mình",
  车: "xe cộ",
  車: "xe cộ",
  辛: "cay/vất vả",
  辰: "thời gian",
  辵: "bước đi",
  邑: "vùng đất",
  酉: "rượu/bình",
  釆: "phân biệt",
  里: "làng/dặm",
  金: "kim loại",
  钅: "kim loại",
  长: "dài",
  長: "dài",
  门: "cánh cổng",
  門: "cánh cổng",
  阜: "gò đất",
  隶: "kịp/theo",
  隹: "chim ngắn đuôi",
  雨: "mưa",
  青: "xanh",
  靑: "xanh",
  非: "không phải",
  面: "khuôn mặt",
  革: "da thuộc",
  韦: "da mềm",
  韋: "da mềm",
  音: "âm thanh",
  页: "đầu/trang",
  頁: "đầu/trang",
  风: "gió",
  風: "gió",
  飞: "bay",
  飛: "bay",
  食: "ăn uống",
  饣: "ăn uống",
  首: "đầu",
  香: "thơm",
  马: "ngựa",
  馬: "ngựa",
  骨: "xương",
  高: "cao",
  髟: "tóc dài",
  鬼: "ma quỷ",
  鱼: "cá",
  魚: "cá",
  鸟: "chim",
  鳥: "chim",
  鹿: "hươu",
  麦: "lúa mì",
  麻: "cây gai",
  黄: "vàng",
  黑: "đen",
  鼓: "cái trống",
  齐: "đều nhau",
  齿: "răng",
  龙: "rồng",
};

export function describeWordRadicals(
  word: string,
  radicals: Record<string, string>,
): RadicalInfo[] {
  const seen = new Set<string>();
  const out: RadicalInfo[] = [];
  for (const char of word.trim()) {
    if (seen.has(char)) continue;
    const radical = radicals[char];
    if (!radical) continue;
    seen.add(char);
    out.push({
      char,
      radical,
      meaningVi: RADICAL_VI[radical],
    });
  }
  return out;
}
