"use client";

import Image from "next/image";
import { type ReactNode, useState } from "react";
import { splitSymbols } from "@/lib/emoji";
import { emojiFile, hasEmoji } from "./emoji-file";

export function Emoji({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  const [missing, setMissing] = useState("");
  const file = emojiFile(value);
  if (!file || missing === value)
    return (
      <span className={className} data-emoji-fallback="">
        {value}
      </span>
    );

  return (
    <span
      className={className}
      style={{
        display: "inline-flex",
        width: "1em",
        height: "1em",
        verticalAlign: "-0.14em",
        flexShrink: 0,
      }}
    >
      <span className="sr-only">{value}</span>
      <Image
        src={file}
        alt=""
        width={128}
        height={128}
        unoptimized
        draggable={false}
        className="size-full"
        onError={() => setMissing(value)}
      />
    </span>
  );
}

export function EmojiText({ text }: { text: string }) {
  if (!hasEmoji(text)) return text;

  const parts: ReactNode[] = [];
  let words = "";
  for (const symbol of splitSymbols(text)) {
    if (hasEmoji(symbol)) {
      if (words) parts.push(words);
      words = "";
      parts.push(<Emoji key={parts.length} value={symbol} />);
    } else {
      words += symbol;
    }
  }
  if (words) parts.push(words);
  return parts;
}
