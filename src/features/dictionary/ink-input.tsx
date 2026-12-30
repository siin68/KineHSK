"use client";
import { Dialog } from "radix-ui";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Check, Delete, Eraser, PenLine, Search, Undo2, X } from "lucide-react";
import {
  readTemplates,
  recognize,
  type Stroke,
  type Point,
} from "./handwriting";
import styles from "./ink-input.module.css";

type Templates = ReturnType<typeof readTemplates>;
let cached: Promise<Templates> | undefined;
function loadTemplates() {
  cached ??= fetch("/handwriting-v1.bin")
    .then(async (response) => {
      if (!response.ok) throw Error();
      return readTemplates(new Uint8Array(await response.arrayBuffer()));
    })
    .catch((error) => {
      cached = undefined;
      throw error;
    });
  return cached;
}

function position(event: PointerEvent<SVGSVGElement>): Point {
  const box = event.currentTarget.getBoundingClientRect();
  const clamp = (v: number) => Math.max(0, Math.min(256, v * 256));
  return [
    clamp((event.clientX - box.left) / box.width),
    clamp((event.clientY - box.top) / box.height),
  ];
}

function Board({
  search,
  submitLabel = "Tra từ",
  actionIcon = "search",
}: {
  search: (word: string) => void;
  submitLabel?: string;
  actionIcon?: "search" | "check";
}) {
  const [models, setModels] = useState<Templates>();
  const [attempt, retry] = useState(0),
    [failed, setFailed] = useState(false);
  const [strokes, setStrokes] = useState<Stroke[]>([]),
    [drawing, draw] = useState<Stroke>([]);
  const [word, setWord] = useState("");
  const pointer = useRef<number | null>(null);
  useEffect(() => {
    let alive = true;
    loadTemplates().then(
      (data) => {
        if (alive) setModels(data);
      },
      () => {
        if (alive) setFailed(true);
      },
    );
    return () => {
      alive = false;
    };
  }, [attempt]);
  const matches = useMemo(
    () => (models ? recognize(models, strokes) : []),
    [models, strokes],
  );

  function finish(event: PointerEvent<SVGSVGElement>) {
    if (pointer.current !== event.pointerId) return;
    pointer.current = null;
    const next = [...drawing, position(event)];
    setStrokes((previous) => [...previous, next]);
    draw([]);
  }
  return (
    <>
      <div className={styles.header}>
        <Dialog.Title asChild>
          <h2>
            <PenLine size={22} /> Viết tay chữ Hán
          </h2>
        </Dialog.Title>
        <Dialog.Close className="icon" aria-label="Đóng bảng viết">
          <X />
        </Dialog.Close>
      </div>
      <Dialog.Description>
        Viết từng nét rồi chọn chữ gợi ý. Viết tiếp để ghép từ.
      </Dialog.Description>
      <div className={styles.workspace}>
        <div className={styles.pad}>
          <svg
            viewBox="0 0 256 256"
            role="img"
            aria-label="Ô viết chữ Hán"
            onPointerDown={(event) => {
              if (
                !event.isPrimary ||
                event.button !== 0 ||
                pointer.current !== null ||
                strokes.length >= 40
              )
                return;
              event.currentTarget.setPointerCapture(event.pointerId);
              pointer.current = event.pointerId;
              draw([position(event)]);
            }}
            onPointerMove={(event) => {
              if (event.pointerId !== pointer.current) return;
              const p = position(event);
              draw((path) => {
                const last = path[path.length - 1];
                if (
                  path.length >= 512 ||
                  (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 1.5)
                )
                  return path;
                return [...path, p];
              });
            }}
            onPointerUp={finish}
            onLostPointerCapture={(event) => {
              if (pointer.current === event.pointerId) {
                pointer.current = null;
                draw([]);
              }
            }}
          >
            <path
              d="M0 0L256 256M0 256L256 0M128 0V256M0 128H256"
              stroke="currentColor"
              strokeDasharray="4 5"
              opacity=".18"
            />
            {[...strokes, drawing].map(
              (stroke, i) =>
                stroke.length > 0 && (
                  <polyline
                    key={i}
                    points={stroke.map((p) => p.join(",")).join(" ")}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                ),
            )}
          </svg>
          {strokes.length === 0 && !drawing.length && <span>Viết ở đây</span>}
        </div>
        <div className={styles.pick}>
          <div className={styles.tools}>
            <button
              type="button"
              className="textlink"
              disabled={!strokes.length}
              onClick={() => setStrokes((s) => s.slice(0, -1))}
            >
              <Undo2 /> Lùi một nét
            </button>
            <button
              type="button"
              className="textlink"
              disabled={!strokes.length}
              onClick={() => setStrokes([])}
            >
              <Eraser /> Xóa bảng
            </button>
          </div>
          <div className={styles.caption}>
            <b>Gợi ý</b>
            <small aria-live="polite">
              {strokes.length} nét
              {matches.length ? " · " + matches.length + " chữ" : ""}
            </small>
          </div>
          {failed ? (
            <div role="alert">
              Chưa tải được mẫu chữ.{" "}
              <button
                className="textlink"
                type="button"
                onClick={() => {
                  setFailed(false);
                  retry((n) => n + 1);
                }}
              >
                Thử lại
              </button>
            </div>
          ) : !models ? (
            <p role="status">Đang tải mẫu chữ…</p>
          ) : matches.length ? (
            <div className={styles.matches} role="group" aria-label="Chữ gợi ý">
              {matches.map((char) => (
                <button
                  type="button"
                  className="choice"
                  key={char}
                  lang="zh-Hans"
                  disabled={word.length + char.length > 100}
                  onClick={() => {
                    setWord((w) => w + char);
                    setStrokes([]);
                  }}
                >
                  {char}
                </button>
              ))}
            </div>
          ) : (
            <p className={styles.empty}>
              {strokes.length
                ? "Thử lùi một nét hoặc viết lại rõ hơn."
                : "Gợi ý sẽ thay đổi sau mỗi nét."}
            </p>
          )}
        </div>
      </div>
      <div className={styles.footer}>
        <div className={styles.composed}>
          {word ? (
            <output lang="zh-Hans" aria-label="Từ đã ghép">
              {word}
            </output>
          ) : (
            <small>Chưa chọn chữ</small>
          )}
          <button
            type="button"
            className="icon"
            aria-label="Xóa chữ cuối"
            disabled={!word}
            onClick={() => setWord((w) => Array.from(w).slice(0, -1).join(""))}
          >
            <Delete />
          </button>
        </div>
        <button
          type="button"
          className="btn"
          disabled={!word}
          onClick={() => search(word)}
        >
          {submitLabel} {actionIcon === "check" ? <Check /> : <Search />}
        </button>
      </div>
    </>
  );
}

export function InkInput({
  onSearch,
  triggerLabel = "Viết tay",
  submitLabel = "Tra từ",
  actionIcon = "search",
}: {
  onSearch: (word: string) => void;
  triggerLabel?: string;
  submitLabel?: string;
  actionIcon?: "search" | "check";
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger type="button" className={"btn alt " + styles.trigger}>
        <PenLine /> {triggerLabel}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={styles.dialog}>
          <Board
            submitLabel={submitLabel}
            actionIcon={actionIcon}
            search={(word) => {
              setOpen(false);
              onSearch(word);
            }}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
