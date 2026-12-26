"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, Sparkles } from "lucide-react";
import { api, message } from "@/lib/client";
import type { ReaderAnalysis, ReaderToken } from "@/server/services/cvdict";
import { AudioButton } from "@/features/lesson/audio";
import { TonePinyin } from "@/features/lesson/tone-text";
import styles from "./smart-reader.module.css";

type WordToken = Extract<ReaderToken, { kind: "word" }>;

function levelBand(level: string | null) {
  if (level === "1" || level === "2") return "12";
  if (level === "3" || level === "4") return "34";
  if (level === "5" || level === "6") return "56";
  if (level === "7–9") return "79";
  return "";
}

export function SmartReader({
  samples,
}: {
  samples: { label: string; text: string }[];
}) {
  const [text, setText] = useState(samples[0]?.text ?? "");
  const [analysis, setAnalysis] = useState<ReaderAnalysis | null>(null);
  const [selected, setSelected] = useState<WordToken | null>(null);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showHsk, setShowHsk] = useState(true);
  const [showEditor, setShowEditor] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function runAnalyze(sourceText = text) {
    const clean = sourceText.trim();
    if (!clean || busy) return;
    setBusy(true);
    setError("");
    setSelected(null);
    try {
      const data = await api<ReaderAnalysis>("reader/analyze", { text: clean });
      setAnalysis(data);
      const firstWord = data.tokens.find(
        (t): t is WordToken => t.kind === "word",
      );
      setSelected(firstWord ?? null);
      setShowEditor(false);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={"panel " + styles.wrap}>
      <div className="between">
        <div>
          <h3 className="row">
            <BookOpen size={20} /> Phòng Đọc Thông Minh (Tách từ 122k CVDICT)
          </h3>
          <small>
            {analysis && !showEditor
              ? "Chạm vào từng cụm từ bên dưới để xem nghĩa tiếng Việt, bộ thủ và phát âm."
              : "Dán bất kỳ đoạn tin nhắn WeChat, quy trình công việc hay bài đọc tiếng Trung nào để tách cụm từ miễn phí."}
          </small>
        </div>
        {analysis ? (
          <button
            type="button"
            className="textlink"
            onClick={() => setShowEditor(!showEditor)}
          >
            {showEditor ? "Ẩn ô nhập" : "Dán đoạn khác"}
          </button>
        ) : (
          <span className="chip">
            <Sparkles size={15} /> Đọc theo cụm
          </span>
        )}
      </div>

      {showEditor && (
        <>
          {samples.length > 0 && (
            <div
              className={styles.samples}
              role="group"
              aria-label="Đoạn đọc mẫu"
            >
              {samples.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  className="btn outline"
                  onClick={() => {
                    setText(s.text);
                    void runAnalyze(s.text);
                  }}
                >
                  Thử mẫu: {s.label}
                </button>
              ))}
            </div>
          )}

          <textarea
            className={styles.input}
            value={text}
            maxLength={1200}
            onChange={(e) => setText(e.target.value)}
            placeholder="Dán đoạn tiếng Trung vào đây (tối đa 1.200 ký tự)…"
            aria-label="Đoạn tiếng Trung cần phân tích"
          />

          <div className="between">
            <small>{text.length} / 1.200 ký tự</small>
            <button
              type="button"
              className="btn"
              disabled={busy || !text.trim()}
              onClick={() => void runAnalyze()}
            >
              {busy ? "Đang tách từ…" : "Phân tích đoạn văn"}
            </button>
          </div>
        </>
      )}

      {error && <p role="alert">{error}</p>}

      {analysis && (
        <div className="stack">
          <div className="between">
            <div className={styles.stats}>
              <span>
                <b>{analysis.stats.uniqueWords}</b> từ riêng biệt
              </span>
              <span>HSK 1–2: {analysis.stats.hsk12}</span>
              <span>HSK 3–4: {analysis.stats.hsk34}</span>
              <span>HSK 5–6: {analysis.stats.hsk56}</span>
              {analysis.stats.hsk79 > 0 && (
                <span>HSK 7–9: {analysis.stats.hsk79}</span>
              )}
            </div>
            <div className="row">
              <label className="row">
                <input
                  type="checkbox"
                  checked={showPinyin}
                  onChange={(e) => setShowPinyin(e.target.checked)}
                />
                Pinyin màu
              </label>
              <label className="row">
                <input
                  type="checkbox"
                  checked={showHsk}
                  onChange={(e) => setShowHsk(e.target.checked)}
                />
                Cấp HSK
              </label>
            </div>
          </div>

          <div
            className={styles.reader}
            aria-label="Đoạn văn đã tách từ — bấm từng từ để tra nhanh"
          >
            {analysis.tokens.map((tok, idx) =>
              tok.kind === "plain" ? (
                <span key={idx} className={styles.plain}>
                  {tok.text}
                </span>
              ) : (
                <button
                  key={idx}
                  type="button"
                  className={styles.wordBtn}
                  data-selected={
                    selected?.text === tok.text &&
                    selected?.pinyin === tok.pinyin
                  }
                  data-band={showHsk ? levelBand(tok.level) : ""}
                  onClick={() => setSelected(tok)}
                >
                  {showPinyin && tok.pinyin && (
                    <span className={styles.pyTop}>
                      <TonePinyin pinyin={tok.pinyin} />
                    </span>
                  )}
                  <span className={styles.zh} lang="zh-Hans">
                    {tok.text}
                  </span>
                </button>
              ),
            )}
          </div>

          {selected && (
            <div className={styles.detail} role="status" aria-live="polite">
              <div className="between">
                <div>
                  <span
                    className="han"
                    style={{ fontSize: "2rem" }}
                    lang="zh-Hans"
                  >
                    {selected.text}
                  </span>{" "}
                  {selected.traditional !== selected.text && (
                    <small lang="zh-Hant">({selected.traditional})</small>
                  )}{" "}
                  {selected.level && (
                    <span className="chip">HSK {selected.level}</span>
                  )}
                  <div>
                    <strong>
                      <TonePinyin pinyin={selected.pinyin} />
                    </strong>
                  </div>
                </div>
                <div className="row">
                  <AudioButton text={selected.text} label="Nghe từ" />
                  <Link
                    className="textlink"
                    href={"/dictionary?q=" + encodeURIComponent(selected.text)}
                  >
                    Tra từ điển
                  </Link>
                </div>
              </div>
              <p>{selected.meaningVi}</p>
              {selected.alternates.length > 0 && (
                <small>
                  Âm đọc khác:{" "}
                  {selected.alternates
                    .map((a) => `${a.pinyin} (${a.meaningVi})`)
                    .join(" · ")}
                </small>
              )}
              {selected.radicals.length > 0 && (
                <div className={styles.radRow}>
                  {selected.radicals.map((r) => (
                    <Link
                      key={r.char}
                      href={"/hanzi/" + encodeURIComponent(r.char)}
                      className={styles.radChip}
                    >
                      <b lang="zh-Hans">{r.char}</b> bộ{" "}
                      <b lang="zh-Hans">{r.radical}</b>
                      {r.meaningVi ? ` (${r.meaningVi})` : ""}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          <small>
            Nguồn tách từ & nghĩa mở rộng: CVDICT (Phong Phan, CC-CEDICT · CC
            BY-SA 4.0). Nội dung bạn dán không được lưu trữ.
          </small>
        </div>
      )}
    </section>
  );
}
