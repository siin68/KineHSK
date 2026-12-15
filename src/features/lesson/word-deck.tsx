"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AudioButton } from "./audio";

type Card = { text: string; pinyin: string; meaning: string };
export function WordDeck({ cards }: { cards: Card[] }) {
  const [index, select] = useState(0);
  const word = cards[index];
  if (!word) return null;
  return (
    <section className="deck" aria-label="Thẻ từ vựng học thử">
      <div className="deck-content" aria-live="polite" aria-atomic="true">
        <b lang="zh">{word.text}</b>
        <div>
          <strong>{word.pinyin}</strong>
          <p>{word.meaning}</p>
        </div>
        <AudioButton key={word.text} text={word.text} />
      </div>
      <div className="deck-nav">
        <button
          className="icon"
          aria-label="Từ trước"
          onClick={() => select((index + cards.length - 1) % cards.length)}
        >
          <ChevronLeft />
        </button>
        <div className="deck-dots" aria-hidden="true">
          {cards.map((c, i) => (
            <span key={c.text} className={i === index ? "selected" : ""} />
          ))}
        </div>
        <button
          className="icon"
          aria-label="Từ tiếp theo"
          onClick={() => select((index + 1) % cards.length)}
        >
          <ChevronRight />
        </button>
      </div>
    </section>
  );
}
