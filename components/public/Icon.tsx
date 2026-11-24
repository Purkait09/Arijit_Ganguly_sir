/** Minimal line icons, used only inside buttons where they aid recognition. */
export function Icon({ name }: { name: 'phone' | 'whatsapp' | 'mail' | 'pin' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      {name === 'phone' && <path d="M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5L16 14l4 1.5V19a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z" />}
      {name === 'whatsapp' && (
        <>
          <path d="M4.5 19.5 5.6 16A8 8 0 1 1 8.4 18.6Z" />
          <path d="M9.2 8.6c.2-.4.5-.5.8-.5h.4l.9 2-.6.8a5 5 0 0 0 2.4 2.4l.8-.6 2 .9v.4c0 .3-.1.6-.5.8-.9.5-2.2.4-3.8-.6a8 8 0 0 1-2.8-2.8c-1-1.6-1.1-2.9-.6-3.8Z" />
        </>
      )}
      {name === 'mail' && <><rect x="3.5" y="5.5" width="17" height="13" rx="1.5" /><path d="m4 7 8 6 8-6" /></>}
      {name === 'pin' && <><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15 12 21 12 21Z" /><circle cx="12" cy="10" r="2.3" /></>}
    </svg>
  );
}
