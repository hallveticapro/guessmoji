import { copyFile, mkdir, readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const source = dirname(require.resolve("@twemoji/svg/package.json"));
const target = join(process.cwd(), "public", "emoji");
await mkdir(target, { recursive: true });
const files = (await readdir(source)).filter((file) => file.endsWith(".svg"));
for (let start = 0; start < files.length; start += 64) {
  await Promise.all(
    files.slice(start, start + 64).map((file) =>
      copyFile(join(source, file), join(target, file)),
    ),
  );
}
