import type { DecisionTableType } from '@gorules/jdm-editor';
import { Badge, Card, List, Switch, Tooltip, Typography } from 'antd';
import type { Action } from './api';

type Props = {
  table: DecisionTableType;
  disabledRows: string[];
  actions: Action[];
  onToggle: (rowId: string, active: boolean) => void;
};

/** One line per table row ("Vehicle type 'private' → Base rate 0.03") with its own on/off switch. */
export default function RowsPanel({ table, disabledRows, actions, onToggle }: Props) {
  const off = new Set(disabledRows);
  const label = (field: string | undefined, cell: string) => {
    const a = field === 'action' && actions.find((x) => `'${x.value}'` === cell.trim());
    return a ? a.label : cell;
  };
  const summary = (row: Record<string, string>) => {
    const when = table.inputs.filter((c) => row[c.id]?.trim()).map((c) => `${c.name} ${row[c.id]}`);
    const then = table.outputs.filter((c) => row[c.id]?.trim()).map((c) => `${c.name} ${label(c.field, row[c.id])}`);
    return `${when.length ? when.join(', ') : 'Any'} → ${then.join(', ') || '—'}`;
  };

  return (
    <Card
      size="small"
      title="Rows"
      extra={
        <Typography.Text type="secondary">
          {table.rules.length - table.rules.filter((r) => off.has(r._id)).length} of {table.rules.length} active
        </Typography.Text>
      }
      style={{ height: '100%', overflow: 'auto', borderRadius: 0 }}
    >
      <List
        size="small"
        dataSource={table.rules}
        renderItem={(row, i) => {
          const active = !off.has(row._id);
          return (
            <List.Item
              data-testid={`row-${i + 1}`}
              actions={[
                <Tooltip key="t" title={row._id ? undefined : 'Save first to switch this row'}>
                  <Switch
                    size="small"
                    aria-label={`Row ${i + 1} on/off`}
                    checked={active}
                    disabled={!row._id}
                    onChange={(on) => onToggle(row._id, on)}
                  />
                </Tooltip>,
              ]}
            >
              <List.Item.Meta
                avatar={<Badge status={active ? 'success' : 'default'} />}
                title={
                  <Typography.Text type={active ? undefined : 'secondary'} delete={!active}>
                    Row {i + 1}
                  </Typography.Text>
                }
                description={<span style={{ fontSize: 12 }}>{summary(row)}</span>}
              />
            </List.Item>
          );
        }}
      />
    </Card>
  );
}
