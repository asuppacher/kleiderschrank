import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { t } from '../../i18n';

/** Promise-based confirm / prompt dialogs and short toast messages. */
type DialogRequest =
  | {
      kind: 'confirm';
      title: string;
      message?: string;
      confirmLabel?: string;
      danger?: boolean;
      resolve: (ok: boolean) => void;
    }
  | {
      kind: 'prompt';
      title: string;
      message?: string;
      value?: string;
      placeholder?: string;
      confirmLabel?: string;
      resolve: (value: string | null) => void;
    }
  | { kind: 'alert'; title: string; message?: string; resolve: () => void };

let current: DialogRequest | null = null;
let toastText: string | null = null;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function confirmDialog(opts: { title: string; message?: string; confirmLabel?: string; danger?: boolean }) {
  return new Promise<boolean>((resolve) => {
    current = { kind: 'confirm', ...opts, resolve };
    emit();
  });
}

export function promptDialog(opts: {
  title: string;
  message?: string;
  value?: string;
  placeholder?: string;
  confirmLabel?: string;
}) {
  return new Promise<string | null>((resolve) => {
    current = { kind: 'prompt', ...opts, resolve };
    emit();
  });
}

export function alertDialog(opts: { title: string; message?: string }) {
  return new Promise<void>((resolve) => {
    current = { kind: 'alert', ...opts, resolve };
    emit();
  });
}

export function toast(text: string) {
  toastText = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastText = null;
    emit();
  }, 2400);
  emit();
}

function close() {
  current = null;
  emit();
}

function PromptBody({ req }: { req: Extract<DialogRequest, { kind: 'prompt' }> }) {
  const [value, setValue] = useState(req.value ?? '');
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);
  const submit = () => {
    if (!value.trim()) return;
    close();
    req.resolve(value);
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <h2>{req.title}</h2>
      {req.message && <p>{req.message}</p>}
      <input
        ref={inputRef}
        className="input"
        value={value}
        placeholder={req.placeholder}
        onChange={(e) => setValue(e.target.value)}
        enterKeyHint="done"
      />
      <div className="actions">
        <button
          type="button"
          className="btn"
          onClick={() => {
            close();
            req.resolve(null);
          }}
        >
          {t.common.cancel}
        </button>
        <button type="submit" className="btn primary" disabled={!value.trim()}>
          {req.confirmLabel ?? t.common.save}
        </button>
      </div>
    </form>
  );
}

export function DialogHost() {
  useSyncExternalStore(
    subscribe,
    () => current,
    () => current,
  );
  const toastNow = useSyncExternalStore(
    subscribe,
    () => toastText,
    () => toastText,
  );
  const req = current;

  return (
    <>
      {req && (
        <div className="dialog-wrap" role="dialog" aria-modal="true">
          <div className="dialog">
            {req.kind === 'prompt' && <PromptBody key={req.title + (req.value ?? '')} req={req} />}
            {req.kind === 'confirm' && (
              <>
                <h2>{req.title}</h2>
                {req.message && <p>{req.message}</p>}
                <div className="actions">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      close();
                      req.resolve(false);
                    }}
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="button"
                    className={'btn ' + (req.danger ? 'danger solid' : 'primary')}
                    onClick={() => {
                      close();
                      req.resolve(true);
                    }}
                  >
                    {req.confirmLabel ?? t.common.ok}
                  </button>
                </div>
              </>
            )}
            {req.kind === 'alert' && (
              <>
                <h2>{req.title}</h2>
                {req.message && <p>{req.message}</p>}
                <div className="actions">
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => {
                      close();
                      req.resolve();
                    }}
                  >
                    {t.common.ok}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {toastNow && <div className="toast">{toastNow}</div>}
    </>
  );
}
