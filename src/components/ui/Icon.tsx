const paths = {
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  trash: "M3 6h18M9 6V3h6v3M6 6l1 14q0 1 1 1h8q1 0 1-1l1-14M10 10v7m4-7v7",
  copy: "M9 11q0-2 2-2h8q2 0 2 2v8q0 2-2 2h-8q-2 0-2-2zM5 15q-2 0-2-2V5q0-2 2-2h8q2 0 2 2",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4",
  upload: "M12 15V3M7 8l5-5 5 5M4 15v4q0 2 2 2h12q2 0 2-2v-4",
  check: "m4 12 5 5L20 6",
  play: "M6 4.5Q6 2 8.5 3.5l12 7q2 1.5 0 3l-12 7Q6 22 6 19.5Z",
  "arrow-left": "M20 12H4m7-7-7 7 7 7",
  "arrow-right": "M4 12h16m-7-7 7 7-7 7",
  "chevron-down": "m6 9 6 6 6-6",
  "chevron-right": "m9 6 6 6-6 6",
  edit: "M14 6l4 4m-15 11 1-5L16 4q2-2 4 0t0 4L8 20z",
  cards: "m5 16-2-9q-.3-2 1.5-2.5L13 3m-5 6q.3-2 2.3-1.7L19 8.5q2 .3 1.7 2.3l-1.3 9q-.3 2-2.3 1.7L8.6 20q-2-.3-1.7-2.3z",
  close: "M6 6l12 12m0-12L6 18",
  sparkles: "M10 3Q11 12 19 13 11 14 10 22 9 14 1 13 9 12 10 3ZM19 2v6m-3-3h6m-2 13v4m-2-2h4",
  eye: "M2 12Q12-4 22 12 12 28 2 12ZM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 0 0 7 0Z",
  "eye-off": "m3 3 18 18M9 5.2c4.6-1.8 9.1.5 13 6.8l-2.8 3.6M5.7 6.7 2 12q7.2 11 15.1 5.5M9 10a3 3 0 0 0 4.4 4.4",
  bulb: "M9 17c0-4-4-4.4-4-9a7 7 0 0 1 14 0c0 4.6-4 5-4 9zM10 21h4M9 8q.3-2.3 2.5-2.7",
  settings: "M10 2h4l.8 2.6 2 .9 2.5-1.2 2 3.5-2.1 2 .2 2.2-.2 2.2 2.1 2-2 3.5-2.5-1.2-2 .9L14 22h-4l-.8-2.6-2-.9-2.5 1.2-2-3.5 2.1-2L4.6 12l.2-2.2-2.1-2 2-3.5 2.5 1.2 2-.9ZM15.3 12a3.3 3.3 0 1 0-6.6 0 3.3 3.3 0 0 0 6.6 0Z",
  search: "M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5L21 21",
  back: "M9 5 2 12l7 7m-7-7h12q6 0 7 6",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v5m0-9v.2",
  warning: "M10 4q2-3 4 0l8 14q1 2-2 2H4q-3 0-2-2zM12 9v4m0 3v.1",
  folder: "M3 7q0-2 2-2h4l2 2h8q2 0 2 2v9q0 2-2 2H5q-2 0-2-2zM3 10h18",
  shuffle: "M3 6h2q4 0 6 5l1 2q2 5 6 5h3m-3-3 3 3-3 3M3 18h2q2.5 0 4.3-3M14 9q1.5-3 4-3h3m-3-3 3 3-3 3",
  star: "m12 2 3 6.4 7 .9-5.1 5 .9 7-5.8-3.4-5.8 3.4.9-7-5.1-5 7-.9z",
  home: "M2 11 12 3l10 8M5 9v11h5v-6h4v6h5V9",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2",
  volume: "M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q6 7 0 14",
  mute: "M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6",
  restart: "M4 10a8.5 8.5 0 1 1 1.4 7M4 4v6h6",
  expand: "M9 3H3v6m12-6h6v6m0 6v6h-6M3 15v6h6",
  collapse: "M3 9h6V3m12 6h-6V3M3 15h6v6m12-6h-6v6",
  keyboard: "M2 7q0-2 2-2h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2zM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15.5h8",
  pause: "M8 5v14m8-14v14",
  music: "M9 17V6l11-3v12M9 17c0 4-7 5-7 1s7-5 7-1m11-2c0 4-7 5-7 1s7-5 7-1",
  heart: "M12 21C-7 9 6-2 12 7 18-2 31 9 12 21Z",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  filter: "M3 5h18l-7 8v6l-4 2v-8Z",
  question: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4.5 2.6q-1.5.7-1.5 2.4m0 3v.1",
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" className={className} fill={name === "play" ? "currentColor" : "none"} stroke="currentColor" strokeWidth={name === "pause" ? 4 : 2} strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
