import { Check, FileText, Plus, Trash2, UploadCloud } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { maxTaskLength, maxTasks, readApiResponse, type DocumentResult, type InterviewTask } from './model';

function TaskPreview({ file }: { file: File }) {
  const [url, setUrl] = useState('');
  const isPdf = /\.pdf$/i.test(file.name);

  useEffect(() => {
    const type = isPdf ? 'application/pdf' : /\.png$/i.test(file.name) ? 'image/png' : 'image/jpeg';
    const preview = URL.createObjectURL(file.slice(0, file.size, type));
    setUrl(preview);
    return () => URL.revokeObjectURL(preview);
  }, [file, isPdf]);

  if (!url) return null;
  return <div className="assignment-preview">
    <a href={url} target="_blank" rel="noreferrer"><FileText size={16} /> {file.name} <span>(opens in a new tab)</span></a>
    {isPdf
      ? <object data={url} type="application/pdf" aria-label={`Preview of ${file.name}`}>Open the PDF above to preview it.</object>
      : <img src={url} alt={`Preview of ${file.name}`} />}
  </div>;
}

function TaskEditor({ task, number, language, canExtract, update, remove }: {
  task: InterviewTask; number: number; language: string; canExtract: boolean; update: (patch: Partial<InterviewTask>) => void; remove: () => void;
}) {
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [notice, setNotice] = useState('');
  const active = useRef<AbortController | null>(null);
  const label = useId();

  useEffect(() => () => active.current?.abort(), []);

  async function extract(file: File) {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(120000)]);
    setProcessing(true);
    setError('');
    setNotice('');
    try {
      const type = /\.pdf$/i.test(file.name) ? 'application/pdf' : /\.png$/i.test(file.name) ? 'image/png' : 'image/jpeg';
      const lang = language === 'Hindi' ? 'hi-IN' : 'en-IN';
      const job = await readApiResponse<{ id: string }>(await fetch('/api/documents?language=' + lang, {
        method: 'POST', headers: { 'Content-Type': type }, body: file, signal,
      }));
      while (!signal.aborted) {
        const result = await readApiResponse<DocumentResult>(await fetch('/api/documents/' + encodeURIComponent(job.id), { signal, cache: 'no-store' }));
        signal.throwIfAborted();
        if (result.status === 'complete') {
          update({ text: result.text, confirmed: false });
          setNotice(result.truncated
            ? 'Only the first part of this document is shown. Check the preview and keep the relevant assignment text.'
            : result.partial ? 'Only part of this document was read. Compare it with the preview and fill in anything missing.'
              : 'Text extracted. Check it against the preview before confirming.');
          return;
        }
        await new Promise(resolve => window.setTimeout(resolve, 2500));
      }
      signal.throwIfAborted();
    } catch (failure) {
      if (controller.signal.aborted) return;
      setError(signal.aborted ? 'Extraction timed out. Type or paste the text below.' :
        (failure instanceof Error ? failure.message : 'Extraction failed.') + ' You can type or paste the text below.');
    } finally {
      if (active.current === controller && !controller.signal.aborted) setProcessing(false);
    }
  }

  function enterManually() {
    active.current?.abort();
    active.current = null;
    setProcessing(false);
    setNotice('');
    document.getElementById(label)?.focus();
  }

  function attach(file: File | undefined) {
    if (!file) return;
    if (!/\.(jpe?g|png|pdf)$/i.test(file.name) || file.size === 0 || file.size > 10 * 1024 * 1024) {
      setError('Select a nonempty JPG, PNG, or PDF up to 10 MB.');
      return;
    }
    setError('');
    setNotice('');
    update({ file, confirmed: false });
    if (canExtract) void extract(file);
  }

  return <fieldset className="assignment">
    <legend>Task {number}</legend>
    <label className={`upload ${dragging ? 'dragging' : ''}`}
      onDragOver={event => { event.preventDefault(); setDragging(true); }}
      onDragLeave={event => { if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setDragging(false); }}
      onDrop={event => {
        event.preventDefault();
        setDragging(false);
        if (event.dataTransfer.files.length > 1) {
          setError('Drop one file per task. Add another task for your next file.');
          return;
        }
        attach(event.dataTransfer.files[0]);
      }}>
      <input className="visually-hidden" type="file" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" onChange={event => {
        attach(event.currentTarget.files?.[0]);
        event.currentTarget.value = '';
      }} />
      <span className="icon-tile purple"><UploadCloud size={22} /></span>
      <strong>{task.file ? 'Replace attachment' : 'Drag a photo or PDF here'}</strong>
      <span><b>Browse files</b> · JPG, PNG, or PDF · Up to 10 MB</span>
    </label>
    {processing && <div className="quiz-explanation" role="status">Reading the assignment with Sarvam Document AI…</div>}
    {notice && <p className="assignment-note" role="status">{notice}</p>}
    {error && <p className="error-text" role="alert">{error}</p>}
    {task.file && <TaskPreview key={`${task.file.name}-${task.file.lastModified}`} file={task.file} />}
    <label htmlFor={label}>Assignment description
      <textarea id={label} rows={5} maxLength={maxTaskLength} readOnly={processing} value={task.text} placeholder="Review, type, or paste your assignment here…" onChange={event => update({ text: event.target.value, confirmed: false })} />
    </label>
    {task.text.length > maxTaskLength && <p className="assignment-note">Keep the relevant sections and shorten this text to {maxTaskLength.toLocaleString()} characters to confirm it.</p>}
    {task.confirmed && <p className="text-button" role="status"><Check size={16} /> {task.text.trim() ? 'Assignment text confirmed' : 'Attachment kept as a preview only'}</p>}
    <div className="task-actions">
      {processing && <button type="button" className="button secondary" onClick={enterManually}>Enter text manually</button>}
      {!processing && !task.confirmed && task.text.trim() && <button type="button" className="button primary" disabled={task.text.length > maxTaskLength} onClick={() => update({ confirmed: true })}><Check size={16} /> Confirm text</button>}
      {!processing && task.file && !task.confirmed && !task.text.trim() && <button type="button" className="button secondary" onClick={() => update({ confirmed: true })}>Keep preview only</button>}
      {canExtract && !processing && task.file && !task.confirmed && <button type="button" className="text-button" onClick={() => task.file && void extract(task.file)}>{error ? 'Extract text again' : 'Extract text'}</button>}
      <button type="button" className="text-button" onClick={remove}><Trash2 size={15} /> Remove task {number}</button>
    </div>
  </fieldset>;
}

export function TaskEntry({ tasks, language, canExtract, change }: {
  tasks: InterviewTask[]; language: string; canExtract: boolean; change: (update: (current: InterviewTask[]) => InterviewTask[]) => void;
}) {
  return <div className="fields">
    <p className="assignment-note">{canExtract ? 'Uploads are sent to Sarvam Document AI. Review and confirm the text you want to use.'
      : 'Automatic extraction is unavailable. You can preview your file and type or paste the assignment below.'}</p>
    {!tasks.length && <p className="assignment-note">No tasks added. Add one or continue to review.</p>}
    {tasks.map((task, index) => <TaskEditor key={task.id} task={task} number={index + 1} language={language} canExtract={canExtract}
      update={patch => change(current => current.map(item => item.id === task.id ? { ...item, ...patch } : item))}
      remove={() => change(current => current.filter(item => item.id !== task.id))} />)}
    {tasks.length < maxTasks && <button className="button secondary add-assignment" type="button" onClick={() => {
      const id = crypto.randomUUID();
      change(current => [...current, { id, text: '' }]);
    }}><Plus size={17} /> {tasks.length ? 'Add another task' : 'Add a task'}</button>}
  </div>;
}
