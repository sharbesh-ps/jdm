import { useState } from 'react';
import { DecisionTable } from '@gorules/jdm-editor';
import type { DecisionGraphType, DecisionTableType } from '@gorules/jdm-editor';

type Props = {
  value: DecisionGraphType;
  onChange: (graph: DecisionGraphType) => void;
};

/**
 * Edits the decision-table nodes of the graph as plain tables (no flowchart).
 * It reads and writes the same graph as the Flow tab, so changes show up in both.
 */
export default function TablePanel({ value, onChange }: Props) {
  const tables = value.nodes.filter((n) => n.type === 'decisionTableNode');
  const [selectedId, setSelectedId] = useState<string>();
  const selected = tables.find((n) => n.id === selectedId) ?? tables[0];

  if (!selected) {
    return (
      <div style={styles.empty}>
        This decision has no tables yet. Add a <strong>Decision Table</strong> node in the Flow tab and it will
        appear here.
      </div>
    );
  }

  const updateTable = (content: DecisionTableType) => {
    // The table can report a change that isn't one (e.g. on mount); skip those so
    // the graph isn't rewritten for nothing.
    if (JSON.stringify(content) === JSON.stringify(selected.content)) return;
    onChange({
      ...value,
      nodes: value.nodes.map((n) => (n.id === selected.id ? { ...n, content } : n)),
    });
  };

  return (
    <div style={styles.wrap}>
      {tables.length > 1 && (
        <div style={styles.bar}>
          <label htmlFor="table-select">Table</label>
          <select id="table-select" value={selected.id} onChange={(e) => setSelectedId(e.target.value)}>
            {tables.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name || t.id}
              </option>
            ))}
          </select>
        </div>
      )}
      <div style={styles.table}>
        <DecisionTable
          key={selected.id}
          id={selected.id}
          name={selected.name}
          tableHeight="100%"
          mountDialogsOnBody
          value={selected.content as DecisionTableType}
          onChange={updateTable}
        />
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  wrap: { display: 'flex', flexDirection: 'column', height: '100%' },
  bar: { display: 'flex', gap: 8, alignItems: 'center', padding: 8, borderBottom: '1px solid #eee' },
  table: { flex: 1, minHeight: 0, overflow: 'hidden' },
  empty: { padding: 24, color: '#555' },
};
