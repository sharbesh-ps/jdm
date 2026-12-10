import { useMemo, useState } from 'react';
import { DecisionGraph, GraphSimulator } from '@gorules/jdm-editor';
import type { DecisionGraphType, Simulation, SimulationOk } from '@gorules/jdm-editor';
import { PlayCircleOutlined } from '@ant-design/icons';
import { Alert, Select, Space, Tag, Typography } from 'antd';
import type { Rule } from './api';

type Props = { rules: Rule[]; products: string[] };

// motor-private-base-rate → motorPrivateBaseRate (where the rule's result goes in the output)
const camel = (id: string) => id.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());

/**
 * Builds one graph from a product's ACTIVE rules: Request → each rule's table → Response.
 * Each table writes under its own key, so results from different rules don't overwrite each other.
 * Inactive rules are left out, exactly as in a real quote.
 */
function buildGraph(rules: Rule[]): DecisionGraphType {
  const gap = 140;
  const top = ((rules.length - 1) * gap) / 2;
  return {
    nodes: [
      { id: 'request', type: 'inputNode', name: 'Request', position: { x: 0, y: top }, content: {} },
      ...rules.map((r, i) => ({
        id: r.id,
        type: 'decisionTableNode' as const,
        name: r.name,
        position: { x: 320, y: i * gap },
        // Rows switched off are removed, exactly as in a real quote
        content: {
          ...r.table,
          rules: r.table.rules.filter((row) => !r.disabledRows?.includes(row._id)),
          outputPath: camel(r.id),
        },
      })),
      { id: 'response', type: 'outputNode', name: 'Response', position: { x: 720, y: top }, content: {} },
    ],
    edges: rules.flatMap((r) => [
      { id: `in-${r.id}`, type: 'edge', sourceId: 'request', targetId: r.id },
      { id: `out-${r.id}`, type: 'edge', sourceId: r.id, targetId: 'response' },
    ]),
  } as DecisionGraphType;
}

export default function RulesSimulator({ rules, products }: Props) {
  // Start on the first product that has something switched on
  const [product, setProduct] = useState(
    () => products.find((p) => rules.some((r) => r.product === p && r.status === 'active')) ?? products[0] ?? '',
  );
  const [simulation, setSimulation] = useState<Simulation>();

  const active = useMemo(() => rules.filter((r) => r.product === product && r.status === 'active'), [rules, product]);
  const inactive = rules.filter((r) => r.product === product && r.status !== 'active');
  const graph = useMemo(() => buildGraph(active), [active]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Space wrap style={{ padding: '8px 16px', background: '#fff', borderBottom: '1px solid #f0f0f0' }}>
        <Typography.Text>Product</Typography.Text>
        <Select
          aria-label="Product"
          value={product}
          style={{ width: 200 }}
          options={products.map((p) => ({ value: p, label: p }))}
          onChange={(p) => {
            setProduct(p);
            setSimulation(undefined);
          }}
        />
        <Typography.Text type="secondary">Running:</Typography.Text>
        {active.map((r) => (
          <Tag key={r.id} color="green">
            {r.name}
            {r.disabledRows?.length ? ` (${r.disabledRows.length} row${r.disabledRows.length > 1 ? 's' : ''} off)` : ''}
          </Tag>
        ))}
        {inactive.map((r) => (
          <Tag key={r.id} style={{ textDecoration: 'line-through' }}>
            {r.name} (off)
          </Tag>
        ))}
      </Space>

      {active.length === 0 ? (
        <Alert
          type="warning"
          showIcon
          style={{ margin: 16 }}
          message={`No active rules for ${product}. Switch one on in the Rules tab.`}
        />
      ) : (
        <div style={{ flex: 1, minHeight: 0 }}>
          <DecisionGraph
            // Rebuild when the set of active rules changes
            key={`${product}:${active.map((r) => r.id + r.updatedAt).join(',')}`}
            value={graph}
            disabled
            hideLeftToolbar
            // Zoom so every rule is visible
            onReactFlowInit={(flow) => setTimeout(() => flow.fitView({ padding: 0.2 }), 50)}
            defaultActivePanel="simulator"
            simulate={simulation}
            panels={[
              {
                id: 'simulator',
                title: 'Simulator',
                icon: <PlayCircleOutlined />,
                renderPanel: () => (
                  <GraphSimulator
                    defaultRequest={JSON.stringify(
                      { vehicleType: 'private', carAge: 12, driverAge: 22, sumInsured: 1000000 },
                      null,
                      2,
                    )}
                    onClear={() => setSimulation(undefined)}
                    onRun={async ({ graph, context }) => {
                      try {
                        const res = await fetch('/api/simulate', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ graph, context }),
                        });
                        const data = await res.json();
                        if (!res.ok) {
                          setSimulation({
                            error: {
                              title: 'Error',
                              message: data.message ?? res.statusText,
                              data: { nodeId: data.nodeId },
                            },
                          });
                          return;
                        }
                        setSimulation({ result: { ...(data as Omit<SimulationOk, 'snapshot'>), snapshot: graph } });
                      } catch (e) {
                        setSimulation({
                          error: { title: 'Error', message: e instanceof Error ? e.message : String(e), data: {} },
                        });
                      }
                    }}
                  />
                ),
              },
            ]}
          />
        </div>
      )}
    </div>
  );
}
