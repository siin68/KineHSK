import Link from "next/link";
import { AudioButton } from "@/features/lesson/audio";
import { Save } from "@/features/lesson/actions";
export type Entry = {
  id: string;
  pinyin: string;
  pos: string;
  meaningVi: string;
  level: string | null;
  word: { simplified: string };
  examples: { text: string; pinyin: string; translationVi: string }[];
};
export function WordLine({
  sense: s,
  saved,
  show = true,
  children,
}: {
  sense: Entry;
  saved?: boolean;
  show?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="line word-row">
      {children}
      <Link className="grow" href={"/words/" + s.id}>
        <div className="row">
          <span lang="zh">{s.word.simplified}</span>
          {show && <strong>{s.pinyin}</strong>}
          {s.level && <small>HSK {s.level}</small>}
        </div>
        <p>
          {s.meaningVi} <small>· {s.pos}</small>
        </p>
      </Link>
      <div className="word-tools">
        <AudioButton text={s.word.simplified} />
        <Save id={s.id} initial={saved} />
      </div>
    </div>
  );
}
