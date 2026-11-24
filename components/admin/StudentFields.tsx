type S = { id?: string; name?: string; class_level?: string; board?: string; subjects?: string[]; guardian_phone?: string; batch_id?: string | null; admission_date?: string | null; status?: string };

export function StudentFields({ s, batches, enquiryId }: { s?: S; batches: { id: string; label: string }[]; enquiryId?: string }) {
  return (
    <>
      {s?.id && <input type="hidden" name="id" value={s.id} />}
      {enquiryId && <input type="hidden" name="enquiry_id" value={enquiryId} />}
      <div className="fld"><label htmlFor="sn">Student’s name</label><input id="sn" name="name" defaultValue={s?.name} required maxLength={120} autoComplete="off" /></div>
      <div className="row">
        <div className="fld"><label htmlFor="sc">Class</label><input id="sc" name="class_level" defaultValue={s?.class_level} required maxLength={60} /></div>
        <div className="fld"><label htmlFor="sb">Board</label><input id="sb" name="board" defaultValue={s?.board} maxLength={60} /></div>
      </div>
      <div className="fld"><label htmlFor="ss">Subjects</label><input id="ss" name="subjects" defaultValue={s?.subjects?.join(', ')} maxLength={400} /><span className="hint">Separate with commas.</span></div>
      <div className="fld"><label htmlFor="sg">Guardian contact number</label><input id="sg" name="guardian_phone" type="tel" defaultValue={s?.guardian_phone} required maxLength={20} autoComplete="off" /></div>
      <div className="row">
        <div className="fld"><label htmlFor="sbt">Batch</label><select id="sbt" name="batch_id" defaultValue={s?.batch_id ?? ''}><option value="">Not assigned</option>{batches.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}</select></div>
        <div className="fld"><label htmlFor="sad">Admission date</label><input id="sad" type="date" name="admission_date" defaultValue={s?.admission_date ?? ''} /></div>
        <div className="fld"><label htmlFor="sst">Status</label><select id="sst" name="status" defaultValue={s?.status ?? 'active'}><option value="active">Active</option><option value="paused">Paused</option><option value="left">Left</option></select></div>
      </div>
      <p className="hint">Record only what is needed to run classes. Do not add identity documents, home addresses or health information.</p>
    </>
  );
}
