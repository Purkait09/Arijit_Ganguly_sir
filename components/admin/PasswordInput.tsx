'use client';
import { useState } from 'react';

export function PasswordInput({ id, name, autoComplete, describedBy }: { id: string; name: string; autoComplete: string; describedBy?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw-wrap">
      <input id={id} name={name} type={show ? 'text' : 'password'} autoComplete={autoComplete} required maxLength={128}
             spellCheck={false} autoCapitalize="none" aria-describedby={describedBy} />
      <button type="button" className="pw-toggle" onClick={() => setShow((v) => !v)} aria-controls={id} aria-pressed={show}>
        {show ? 'Hide' : 'Show'}<span className="visually-hidden"> password</span>
      </button>
    </div>
  );
}
