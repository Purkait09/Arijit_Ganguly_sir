import { MODE_LABEL, type PublicCourse } from '@/lib/public-data';

/** Published batches for a set of classes. Shows nothing but a plain note when none are published. */
export function BatchTable({ courses }: { courses: PublicCourse[] }) {
  const rows = courses.flatMap((c) => c.batches.map((b) => ({ c, b })));
  if (rows.length === 0) return <p className="batch-note">Batch timings and availability are shared on enquiry.</p>;
  return (
    <table className="ctable batch-table">
      <caption className="visually-hidden">Batches, with schedule, mode and availability</caption>
      <thead><tr><th scope="col">Batch</th><th scope="col">Schedule</th><th scope="col">Mode</th><th scope="col">Availability</th></tr></thead>
      <tbody>
        {rows.map(({ c, b }) => (
          <tr key={b.id}>
            <th scope="row" data-label="Batch">{b.name}<span className="batch-sub">{[c.classLevel, c.board].filter(Boolean).join(' · ')}</span></th>
            <td data-label="Schedule">{b.schedule || 'On enquiry'}</td>
            <td data-label="Mode">{MODE_LABEL[b.mode] ?? b.mode}{b.groupType === 'individual' ? ', individual' : ''}</td>
            <td data-label="Availability">{b.availability || 'Ask'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
