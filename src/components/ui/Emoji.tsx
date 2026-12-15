"use client";

import Image from "next/image";
import { type ReactNode, useState } from "react";
import { splitSymbols } from "@/lib/emoji";
import { emojiFile, hasEmoji } from "./emoji-file";

function fitNativeClue(text: HTMLSpanElement | null) {
  if (!text) return;
  const fit = (width: number, height: number) => {
    if (width > 0 && height > 0)
      text.style.transform = `scale(${Math.min(1, height / width)})`;
  };
  if (typeof ResizeObserver === "undefined") {
    fit(text.offsetWidth, text.offsetHeight);
    return;
  }
  const observer = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    fit(width, height);
  });
  observer.observe(text);
  return () => observer.disconnect();
}

function NativeClue({
  value,
  pending = false,
}: {
  value: string;
  pending?: boolean;
}) {
  return (
    <span className={pending ? "native-clue emoji-placeholder" : "native-clue"}>
      <span ref={fitNativeClue} data-emoji-fallback={pending ? undefined : ""}>
        {value}
      </span>
    </span>
  );
}

export function Emoji({
  value,
  className,
  clue = false,
}: {
  value: string;
  className?: string;
  clue?: boolean;
}) {
  const [image, setImage] = useState<{ value: string; loaded: boolean }>();
  const file = emojiFile(value);
  const pending = clue && image?.value !== value;
  if (!file || (image?.value === value && !image.loaded))
    return clue ? (
      <NativeClue value={value} />
    ) : (
      <span className={className} data-emoji-fallback="">
        {value}
      </span>
    );

  return (
    <span
      className={className}
      style={{
        display: "inline-flex",
        position: clue ? "relative" : undefined,
        width: "1em",
        height: "1em",
        verticalAlign: "-0.14em",
        flexShrink: 0,
      }}
    >
      {pending ? (
        <NativeClue value={value} pending />
      ) : (
        <span className="sr-only">{value}</span>
      )}
      <Image
        src={file}
        alt=""
        width={128}
        height={128}
        unoptimized
        draggable={false}
        className="size-full"
        loading={clue ? "eager" : "lazy"}
        style={
          pending ? { position: "absolute", visibility: "hidden" } : undefined
        }
        onLoad={clue ? () => setImage({ value, loaded: true }) : undefined}
        onError={() => setImage({ value, loaded: false })}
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
