'use client';
import { useActionState, useEffect, useRef, type ReactNode } from 'react';
import type { ActionState } from '@/lib/actions/types';

type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

/**
 * Wraps a server action with pending state, an accessible status/error region and field errors.
 * Field components read errors through the `data-error-for` attribute rendered below.
 */
export function ActionForm({ action, children, submit = 'Save', className = 'form', confirm, resetOnOk = false, extra, danger = false, render }: {
  action: Action; children?: ReactNode; submit?: string; className?: string; confirm?: string; resetOnOk?: boolean;
  extra?: ReactNode; danger?: boolean; render?: (s: ActionState) => ReactNode;
}) {
  const [state, run, pending] = useActionState<ActionState, FormData>(action, {});
  const ref = useRef<HTMLFormElement>(null);
  const msgRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.ok && resetOnOk) ref.current?.reset();
    if (state.message || state.errors) msgRef.current?.focus();
  }, [state, resetOnOk]);
  const errs = Object.entries(state.errors ?? {});
  return (
    <form ref={ref} action={run} className={className} noValidate
          onSubmit={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}>
      {(state.message || errs.length > 0) && (
        <div ref={msgRef} tabIndex={-1} role={state.ok ? 'status' : 'alert'} className={`msg ${state.ok ? 'msg-ok' : 'msg-err'}`}>
          {errs.length > 0 ? <strong>There is a problem</strong> : state.message}
          {errs.length > 0 && (
            <ul>{errs.map(([k, v]) => (
              <li key={k}><a href={`#${k}`} onClick={(e) => {
                e.preventDefault();
                const el = ref.current?.elements.namedItem(k);
                (el instanceof RadioNodeList ? (el[0] as HTMLElement) : (el as HTMLElement | null))?.focus();
              }}>{v}</a></li>
            ))}</ul>
          )}
        </div>
      )}
      {children}
      {render?.(state)}
      <div className="actions-row">
        <button type="submit" className={`btn${danger ? ' btn-danger' : ''}`} disabled={pending}>{pending ? 'Working…' : submit}</button>
        {extra}
      </div>
    </form>
  );
}
