"use client";

import Image from "next/image";
import { useState } from "react";
import { emojiFile } from "./emoji-file";

export function Emoji({ value, className }: { value: string; className?: string }) {
  const [missing, setMissing] = useState("");
  const file = emojiFile(value);
  if (!file || missing === value) return <span className={className}>{value}</span>;

  return (
    <span className={className} style={{ display: "inline-flex", width: "1em", height: "1em", verticalAlign: "-0.14em", flexShrink: 0 }}>
      <span className="sr-only">{value}</span>
      <Image src={file} alt="" width={128} height={128} unoptimized draggable={false}
        className="size-full" onError={() => setMissing(value)} />
    </span>
  );
}

export function EmojiText({ text }: { text: string }) {
  if (!/[\p{Extended_Pictographic}\p{Emoji_Presentation}\u20e3▦]/u.test(text)) return <>{text}</>;
  const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
  return <>{Array.from(segmenter.segment(text), ({ segment, index }) =>
    emojiFile(segment) ? <Emoji key={index} value={segment} /> : segment
  )}</>;
}
