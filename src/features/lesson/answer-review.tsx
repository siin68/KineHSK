import type { Question } from "./model";

export function Explanation({ item }: { item: Question }) {
  const { feedback, prompt, cuePinyin } = item;
  if (!feedback) return null;
  // The generated vocabulary gloss repeats the card and reveals its reverse.
  if (
    cuePinyin &&
    feedback.explanation ===
      [prompt.cue, cuePinyin, feedback.solution].join(" · ")
  )
    return null;
  return <p>{feedback.explanation}</p>;
}

export function AnswerReview({ item }: { item: Question }) {
  const { selected, prompt } = item;
  if (!selected || !("value" in selected)) {
    return (
      <p>
        {selected?.type === "skip"
          ? "Bạn đã bỏ qua câu này."
          : "Bạn chưa trả lời câu này."}
      </p>
    );
  }
  const answers = Array.isArray(selected.value)
    ? selected.value
    : [selected.value];
  const labels = answers.map((value, i) => {
    if (!("options" in prompt)) return value;
    const label = prompt.options.find((o) => o.id === value)?.label;
    return prompt.type === "match"
      ? prompt.left[i]?.label + " → " + label
      : label;
  });
  return (
    <p>
      Bạn đã trả lời <b>{labels.join(prompt.type === "order" ? " " : " · ")}</b>
    </p>
  );
}
