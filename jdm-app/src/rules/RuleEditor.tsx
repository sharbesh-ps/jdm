import { useState } from 'react';
import { DecisionTable, type DecisionTableType } from '@gorules/jdm-editor';
import { Alert, Badge, Button, Popconfirm, Select, Space, Typography } from 'antd';
import { api, formatUpdated, type Action, type Rule } from './api';
import RowsPanel from './RowsPanel';

type Props = {
  rule: Rule;
  actions: Action[];
  onBack: () => void;
  onSaved: (rule: Rule) => void;
};

/** The output column holding an action (must match ACTION_FIELD in jdm-backend). */
const ACTION_FIELD = 'action';

// Cells hold expressions, so an action is stored quoted: 'refer'
const toCell = (v: string | undefined) => (v ? `'${v}'` : '');
const fromCell = (c: string) => c.trim().replace(/^(['"])(.*)\1$/, '$2');

export default function RuleEditor({ rule, actions, onBack, onSaved }: Props) {
  const [table, setTable] = useState<DecisionTableType>(rule.table);
  const [disabledRows, setDisabledRows] = useState<string[]>(rule.disabledRows ?? []);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  const save = async () => {
    setSaving(true);
    setMessage(undefined);
    try {
      const saved = await api.saveTable(rule.id, table, disabledRows);
      onSaved(saved);
      setTable(saved.table);
      setDisabledRows(saved.disabledRows ?? []);
      setDirty(false);
      setMessage({ ok: true, text: 'Saved' });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : String(e) });
    } finally {
      setSaving(false);
    }
  };

  const backButton = <Button onClick={dirty ? undefined : onBack}>← Rules</Button>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '8px 16px',
          background: '#fff',
          borderBottom: '1px solid #f0f0f0',
        }}
      >
        {dirty ? (
          <Popconfirm title="You have unsaved changes. Leave without saving?" okText="Leave" onConfirm={onBack}>
            {backButton}
          </Popconfirm>
        ) : (
          backButton
        )}
        <div>
          <Typography.Text strong>{rule.name}</Typography.Text>
          <div>
            <Badge
              status={rule.status === 'active' ? 'success' : 'default'}
              text={
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {rule.status === 'active' ? 'Active' : 'Inactive'} · last updated {formatUpdated(rule)}
                </Typography.Text>
              }
            />
          </div>
        </div>
        <Space style={{ marginLeft: 'auto' }}>
          {!message && dirty && <Typography.Text type="warning">Unsaved changes</Typography.Text>}
          {message?.ok && <Typography.Text type="success">Saved</Typography.Text>}
          <Button type="primary" onClick={save} disabled={!dirty} loading={saving}>
            Save
          </Button>
        </Space>
      </div>

      {message && !message.ok && (
        <Alert
          type="error"
          showIcon
          banner
          message="Not saved"
          description={message.text}
          closable
          onClose={() => setMessage(undefined)}
        />
      )}

      {/* Dim the rows that are switched off (rows are matched by their position in the table) */}
      <style>
        {table.rules
          .map((r, i) => (disabledRows.includes(r._id) ? i : -1))
          .filter((i) => i >= 0)
          .map(
            (i) =>
              `.rule-table tr.table-row[data-virtual-index="${i}"] td:not(:first-child) { opacity: .35; text-decoration: line-through; }`,
          )
          .join('\n')}
      </style>

      <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
        <div className="rule-table" style={{ flex: 1, minWidth: 0 }}>
          <DecisionTable
            id={rule.id}
            tableHeight="100%"
            mountDialogsOnBody
            permission="edit:rules"
            value={table}
            onChange={(t) => {
              if (JSON.stringify(t) === JSON.stringify(table)) return;
              setTable(t);
              setDirty(true);
              setMessage(undefined);
            }}
            cellRenderer={({ column, value, onChange, disabled }) => {
              if (column?.colType !== 'output' || column.field !== ACTION_FIELD) return undefined;
              const current = fromCell(value);
              const known = actions.some((a) => a.value === current);
              return (
                <Select
                  aria-label="Action"
                  size="small"
                  variant="borderless"
                  style={{ width: '100%' }}
                  value={current || undefined}
                  placeholder="—"
                  allowClear
                  disabled={disabled}
                  status={current && !known ? 'error' : undefined}
                  onChange={(v?: string) => onChange(toCell(v))}
                  options={[
                    ...(current && !known
                      ? [{ value: current, label: `⚠ ${current} (not allowed)`, disabled: true }]
                      : []),
                    ...actions.map((a) => ({ value: a.value, label: a.label, title: a.meaning })),
                  ]}
                />
              );
            }}
          />
        </div>
        <div style={{ width: 340, borderLeft: '1px solid #f0f0f0' }}>
          <RowsPanel
            table={table}
            disabledRows={disabledRows}
            actions={actions}
            onToggle={(rowId, on) => {
              setDisabledRows((d) => (on ? d.filter((x) => x !== rowId) : [...d, rowId]));
              setDirty(true);
              setMessage(undefined);
            }}
          />
        </div>
      </div>
    </div>
  );
}
