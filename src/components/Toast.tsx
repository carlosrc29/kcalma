import { useSyncExternalStore } from 'react';

interface ToastState {
  msg: string;
  err: boolean;
  id: number;
}

let state: ToastState | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());

export function toast(msg: string, err = false) {
  state = { msg, err, id: Date.now() };
  emit();
  clearTimeout(timer);
  timer = setTimeout(() => {
    state = null;
    emit();
  }, err ? 4500 : 2600);
}

export function Toaster() {
  const t = useSyncExternalStore(
    (l) => {
      subs.add(l);
      return () => subs.delete(l);
    },
    () => state,
  );
  if (!t) return null;
  return (
    <div key={t.id} className={`toast${t.err ? ' err' : ''}`} role="status">
      {t.msg}
    </div>
  );
}
