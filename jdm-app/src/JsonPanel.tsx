import { useRef, useState } from 'react';
import type { DecisionGraphType } from '@gorules/jdm-editor';

type Props = {
  value: DecisionGraphType;
  onApply: (graph: DecisionGraphType) => void;
  onClose: () => void;
};

export default function JsonPanel({ value, onApply, onClose }: Props) {
  const [text, setText] = useState(() => JSON.stringify(value, null, 2));
  const [dirty, setDirty] = useState(false); // true = you typed changes not applied yet
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  // When the graph changes on the canvas, refresh the JSON (unless you are mid-edit).
  // Done during render rather than in an effect, to avoid an extra render pass.
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (!dirty) setText(JSON.stringify(value, null, 2));
  }

  const apply = () => {
    try {
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
        throw new Error('JSON must have "nodes" and "edges" lists');
      }
      onApply(parsed);
      setDirty(false);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const reset = () => {
    setText(JSON.stringify(value, null, 2));
    setDirty(false);
    setError('');
  };

  const download = () => {
    const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'decision.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const upload = async (file?: File) => {
    if (!file) return;
    setText(await file.text());
    setDirty(true);
    setError('');
  };

  return (
    <div style={styles.wrap}>
      <div style={styles.bar}>
        <strong style={{ marginRight: 'auto' }}>JSON</strong>
        <button style={styles.primary} onClick={apply} disabled={!dirty}>Apply</button>
        <button style={styles.btn} onClick={reset} disabled={!dirty}>Undo edits</button>
        <button style={styles.btn} onClick={() => navigator.clipboard.writeText(text)}>Copy</button>
        <button style={styles.btn} onClick={download}>Download</button>
        <button style={styles.btn} onClick={() => fileInput.current?.click()}>Open file</button>
        <button style={styles.btn} onClick={onClose} title="Hide JSON">✕</button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => upload(e.target.files?.[0])}
        />
      </div>

      {dirty && !error && <div style={styles.note}>Unsaved edits — click Apply to update the graph</div>}
      {error && <div style={styles.error}>⚠ {error}</div>}

      <textarea
        style={styles.textarea}
        spellCheck={false}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setDirty(true);
        }}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            apply();
          }
        }}
      />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  wrap: { display: 'flex', flexDirection: 'column', height: '100%', borderLeft: '1px solid #ddd', background: '#fafafa' },
  bar: { display: 'flex', gap: 6, alignItems: 'center', padding: 8, borderBottom: '1px solid #ddd', flexWrap: 'wrap' },
  btn: { padding: '4px 10px', border: '1px solid #ccc', borderRadius: 4, background: '#fff', cursor: 'pointer' },
  primary: { padding: '4px 10px', border: 'none', borderRadius: 4, background: '#1677ff', color: '#fff', cursor: 'pointer' },
  note: { padding: '6px 10px', background: '#fffbe6', color: '#ad6800', fontSize: 13 },
  error: { padding: '6px 10px', background: '#fff1f0', color: '#cf1322', fontSize: 13 },
  textarea: { flex: 1, border: 'none', outline: 'none', resize: 'none', padding: 12, fontFamily: 'Consolas, monospace', fontSize: 13, lineHeight: 1.5, background: '#fff' },
};