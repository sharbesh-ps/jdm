import { useState } from 'react';
import { Alert, Button, Card, Form, InputNumber, Select, Statistic, Table, Tag, Typography } from 'antd';
import { api, type QuoteRequest, type QuoteResult } from './api';

const ACTION_COLOR: Record<string, string> = { accept: 'green', refer: 'gold', decline: 'red' };

export default function QuoteTester({ products }: { products: string[] }) {
  const [form] = Form.useForm<QuoteRequest>();
  const [result, setResult] = useState<QuoteResult>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const run = async (req: QuoteRequest) => {
    setError('');
    setLoading(true);
    try {
      setResult(await api.quote(req));
    } catch (e) {
      setResult(undefined);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="Try a quote">
      <Typography.Paragraph type="secondary" style={{ marginTop: -8 }}>
        Runs only the rules that are switched on, like a real customer quote.
      </Typography.Paragraph>
      <Form<QuoteRequest>
        form={form}
        layout="horizontal"
        labelCol={{ span: 9 }}
        size="small"
        initialValues={{ product: 'Motor Private', vehicleType: 'private', carAge: 12, driverAge: 22, sumInsured: 1_000_000 }}
        onFinish={run}
      >
        <Form.Item label="Product" name="product" rules={[{ required: true }]}>
          <Select options={products.map((p) => ({ value: p, label: p }))} />
        </Form.Item>
        <Form.Item label="Vehicle type" name="vehicleType" rules={[{ required: true }]}>
          <Select options={[{ value: 'private' }, { value: 'commercial' }]} />
        </Form.Item>
        <Form.Item label="Car age (years)" name="carAge" rules={[{ required: true }]}>
          <InputNumber min={0} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="Driver age" name="driverAge" rules={[{ required: true }]}>
          <InputNumber min={0} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label="Sum insured" name="sumInsured" rules={[{ required: true }]}>
          <InputNumber<number> min={0} style={{ width: '100%' }} formatter={(v) => (v ? Number(v).toLocaleString('en-IN') : '')} parser={(v) => Number((v ?? '').replace(/,/g, ''))} />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={loading}>
          Get quote
        </Button>
      </Form>

      {error && <Alert type="error" showIcon message={error} style={{ marginTop: 12 }} />}

      {result && (
        <div style={{ marginTop: 16 }} data-testid="quote-result">
          <Statistic
            title="Premium"
            value={result.premium ?? 'No price'}
            formatter={(v) => (typeof v === 'number' ? v.toLocaleString('en-IN') : v)}
            suffix={<Tag color={ACTION_COLOR[result.action]}>{result.actionLabel}</Tag>}
          />
          <Typography.Text type="secondary">
            Base rate {result.baseRate === null ? '—' : `${(result.baseRate * 100).toFixed(1)}%`} · extra charges +
            {(result.extraCharge * 100).toFixed(0)}%
          </Typography.Text>
          {result.reasons.length > 0 && (
            <ul style={{ margin: '8px 0', paddingLeft: 18 }}>
              {result.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          )}
          <Table
            size="small"
            rowKey="ruleId"
            pagination={false}
            style={{ marginTop: 8 }}
            dataSource={result.steps}
            columns={[
              { title: 'Rule', dataIndex: 'name' },
              {
                title: 'Outcome',
                dataIndex: 'outcome',
                render: (o: string) => <Tag color={o === 'ran' ? 'blue' : o === 'error' ? 'red' : 'default'}>{o}</Tag>,
              },
              {
                title: 'Matched rows',
                render: (_, s) => (
                  <code style={{ whiteSpace: 'pre-wrap', fontSize: 12 }}>
                    {s.error ?? (s.rows ? s.rows.map((r) => JSON.stringify(r)).join('\n') || 'none' : '')}
                  </code>
                ),
              },
            ]}
          />
        </div>
      )}
    </Card>
  );
}
