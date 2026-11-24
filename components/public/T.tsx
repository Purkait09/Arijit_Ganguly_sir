import type { ReactNode } from 'react';

/**
 * Renders a confirmed value. If the value is missing, shows a "To confirm" chip in development
 * and staging (when `todo` is true) and renders nothing in production.
 */
export function T({ v, label, todo, children }: { v?: string | number | null; label: string; todo: boolean; children?: ReactNode }) {
  if (v !== undefined && v !== null && v !== '') return <>{children ?? v}</>;
  return todo ? <span className="todo">{label}</span> : null;
}

export function Todo({ label, show }: { label: string; show: boolean }) {
  return show ? <span className="todo">{label}</span> : null;
}
