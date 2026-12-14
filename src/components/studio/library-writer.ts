import { CUSTOM_PACKS_STORAGE_KEY } from "@/lib/custom-packs";

type Save = {
  write: () => void;
  waiting: () => void;
  busy: () => void;
  failed: (error: unknown) => void;
};

export function createLibraryWriter() {
  let pending: { save: Save } | null = null;
  let release: (() => void) | null = null;

  function cancel() {
    pending = null;
    release?.();
    release = null;
  }

  function submit(save: Save) {
    try {
      if (release || !navigator.locks?.request) {
        save.write();
        return;
      }
      save.waiting();
      if (pending) {
        pending.save = save;
        return;
      }
      const entry = { save };
      pending = entry;
      void navigator.locks
        .request(CUSTOM_PACKS_STORAGE_KEY, { ifAvailable: true }, (lock) => {
          if (pending !== entry) return;
          pending = null;
          if (!lock) return entry.save.busy();
          // WebKit can grant the next lock before its localStorage cache updates.
          // Keep one writer until the editor leaves or explicitly reloads.
          const held = new Promise<void>((done) => {
            release = done;
          });
          entry.save.write();
          return held;
        })
        .catch((error) => {
          if (pending !== entry) return;
          pending = null;
          entry.save.failed(error);
        });
    } catch (error) {
      cancel();
      save.failed(error);
    }
  }

  return { submit, cancel };
}
