import { useState } from 'react';
import { Badge, Button, Card, Popconfirm, Segmented, Switch, Table, Tag, Typography } from 'antd';
import { api, formatUpdated, type Rule } from './api';

type Props = {
  rules?: Rule[];
  onOpen: (id: string) => void;
  onChanged: (rule: Rule) => void;
  onError: (msg: string) => void;
};

type Filter = 'all' | 'active' | 'inactive';

const WHEN_OFF = {
  skip: 'Skipped – price uses the other rules',
  refer: 'Quote goes to an underwriter',
};

export default function RulesList({ rules, onOpen, onChanged, onError }: Props) {
  const [busy, setBusy] = useState<string>();
  const [filter, setFilter] = useState<Filter>('all');

  const setStatus = async (rule: Rule, status: Rule['status']) => {
    setBusy(rule.id);
    try {
      onChanged(await api.setStatus(rule.id, status));
    } catch (e) {
      onError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(undefined);
    }
  };

  const count = (s: Rule['status']) => rules?.filter((r) => r.status === s).length ?? 0;
  const shown = rules?.filter((r) => filter === 'all' || r.status === filter);

  return (
    <Card
      title="Rules"
      extra={
        <Segmented<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: `All (${rules?.length ?? 0})` },
            { value: 'active', label: `Active (${count('active')})` },
            { value: 'inactive', label: `Inactive (${count('inactive')})` },
          ]}
        />
      }
    >
      <Table<Rule>
        rowKey="id"
        size="middle"
        loading={!rules}
        dataSource={shown}
        pagination={false}
        columns={[
          {
            title: 'Name',
            dataIndex: 'name',
            render: (name: string, r) => (
              <>
                <Button type="link" style={{ padding: 0 }} onClick={() => onOpen(r.id)}>
                  {name}
                </Button>
                {r.disabledRows?.length ? (
                  <Tag style={{ marginLeft: 8 }}>
                    {r.disabledRows.length} of {r.table.rules.length} rows off
                  </Tag>
                ) : null}
              </>
            ),
          },
          { title: 'Product', dataIndex: 'product', render: (p: string) => <Tag>{p}</Tag> },
          {
            title: 'Status',
            dataIndex: 'status',
            render: (_: unknown, r) => {
              const active = r.status === 'active';
              const toggle = (
                <Switch
                  aria-label={`${r.name} on/off`}
                  size="small"
                  checked={active}
                  loading={busy === r.id}
                  // Turning on is immediate; turning off goes through the confirm below
                  onClick={() => !active && setStatus(r, 'active')}
                />
              );
              return (
                <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                  {active ? (
                    <Popconfirm
                      title={`Customers are getting quotes from "${r.name}".`}
                      description={
                        <>
                          Turn it off? While it is off: <b>{WHEN_OFF[r.whenOff]}</b>.
                        </>
                      }
                      okText="Turn off"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => setStatus(r, 'inactive')}
                    >
                      {toggle}
                    </Popconfirm>
                  ) : (
                    toggle
                  )}
                  <Badge status={active ? 'success' : 'default'} text={active ? 'Active' : 'Inactive'} />
                </span>
              );
            },
          },
          {
            title: 'When off',
            dataIndex: 'whenOff',
            render: (w: Rule['whenOff']) => <Typography.Text type="secondary">{WHEN_OFF[w]}</Typography.Text>,
          },
          {
            title: 'Last updated',
            dataIndex: 'updatedAt',
            render: (_: unknown, r) => <Typography.Text type="secondary">{formatUpdated(r)}</Typography.Text>,
          },
        ]}
      />
    </Card>
  );
}
