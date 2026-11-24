'use client';
import type { ReactNode } from 'react';
import { ActionForm } from './ActionForm';
import type { ActionState } from '@/lib/actions/types';

/** A form whose successful result reveals one-time recovery codes (shown once, never stored in plain text). */
export function CodesForm({ action, submit, children, next }: {
  action: (p: ActionState, fd: FormData) => Promise<ActionState>; submit: string; children: ReactNode; next?: string;
}) {
  return (
    <ActionForm action={action} submit={submit} render={(s) => s.data?.codes ? (
      <div className="fieldset">
        <p><strong>Save these recovery codes now.</strong> Each works once if you lose access to your authenticator app. They will not be shown again.</p>
        <div className="codes" aria-label="Recovery codes">{s.data.codes.map((c) => <span key={c}>{c}</span>)}</div>
        {next && <p><a className="btn" href={next}>I have saved them — continue</a></p>}
      </div>
    ) : null}>
      {children}
    </ActionForm>
  );
}
