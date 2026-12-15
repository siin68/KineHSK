import { useId } from "react";

export function Lantern({ text }: { text: string }) {
  const id = useId().replaceAll(":", "");
  return (
    <div className="paper-lamp" aria-hidden="true">
      <svg viewBox="0 0 210 210" fill="none">
        <defs>
          <radialGradient id={id + "glow"} cx=".48" cy=".65" r=".65">
            <stop stopColor="#ffae38" />
            <stop offset=".55" stopColor="#fb5522" />
            <stop offset=".86" stopColor="#e12621" />
            <stop offset="1" stopColor="#a90f1a" />
          </radialGradient>
          <linearGradient id={id + "cap"}>
            <stop stopColor="#bd5416" />
            <stop offset=".42" stopColor="#ffe79d" />
            <stop offset="1" stopColor="#db6a16" />
          </linearGradient>
        </defs>
        <path d="M105 25V4M105 159V201" stroke="#ffcd68" strokeWidth="3" />
        <path d="M99 185h12l4 23H95Z" fill="#ff5826" />
        <path d="M105 182v26" stroke="#ffc453" strokeWidth="2" />
        <circle cx="105" cy="177" r="6" fill="#ffbc45" />
        <rect
          x="69"
          y="16"
          width="72"
          height="149"
          rx="6"
          fill={"url(#" + id + "cap)"}
        />
        <rect x="70" y="23" width="70" height="135" fill="#802223" />
        <rect
          x="13"
          y="28"
          width="184"
          height="124"
          rx="60"
          fill={"url(#" + id + "glow)"}
          stroke="#ff9841"
          strokeWidth="2"
        />
        <g stroke="#9b1519" strokeWidth="2" opacity=".37">
          <path d="M79 29C25 42 25 138 79 151M131 29C185 42 185 138 131 151" />
          <path d="M91 29C63 45 63 135 91 151M119 29C147 45 147 135 119 151" />
        </g>
        <g stroke="#ffdb72" strokeWidth="2.5">
          <path d="M35 43Q105 62 175 43M35 137Q105 118 175 137" />
          <path d="M43 37Q105 54 167 37M43 143Q105 126 167 143" opacity=".65" />
        </g>
      </svg>
      <b
        lang="zh"
        style={{
          fontSize: (text.length > 2 ? 0.76 / text.length : 0.3) + "em",
        }}
      >
        {text}
      </b>
    </div>
  );
}
