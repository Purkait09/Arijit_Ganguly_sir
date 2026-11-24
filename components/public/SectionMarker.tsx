export function SectionMarker({ n, label }: { n?: string; label: string }) {
  return (
    <p className="marker label">
      {n && <span className="marker-n">{n}</span>}
      <span>{label}</span>
    </p>
  );
}
