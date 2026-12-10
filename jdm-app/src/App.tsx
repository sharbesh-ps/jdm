import { useState } from 'react';
import { JdmConfigProvider, DecisionGraph, GraphSimulator } from '@gorules/jdm-editor';
import type { DecisionGraphType, Simulation, SimulationOk } from '@gorules/jdm-editor';
import { PlayCircleOutlined } from '@ant-design/icons';
import '@gorules/jdm-editor/dist/style.css';
import sample from './sample.json';
import JsonPanel from './JsonPanel';
import TablePanel from './TablePanel';
import RulesApp from './rules/RulesApp';

type Tab = 'flow' | 'table' | 'rules';
const TAB_LABELS: Record<Tab, string> = { flow: 'Flow', table: 'Table', rules: 'Rules (antd)' };

function App() {
  const [value, setValue] = useState<DecisionGraphType>(sample as DecisionGraphType);
  const [simulation, setSimulation] = useState<Simulation>();
  const [showJson, setShowJson] = useState(true);
  const [tab, setTab] = useState<Tab>('flow');

  return (
    <div style={{ height: '100vh', width: '100vw', display: 'flex' }}>
      {!showJson && (
        <button
          onClick={() => setShowJson(true)}
          style={{ position: 'fixed', bottom: 16, right: 16, zIndex: 1000, padding: '6px 12px', cursor: 'pointer' }}
        >
          {'{ }'} Show JSON
        </button>
      )}

      {/* Left: the visual editor, as a flowchart or as tables */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <div role="tablist" style={tabStyles.bar}>
          {(['flow', 'table', 'rules'] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              style={{ ...tabStyles.tab, ...(tab === t ? tabStyles.active : {}) }}
            >
              {TAB_LABELS[t]}
            </button>
          ))}
        </div>

        <JdmConfigProvider>
          {/* Flow stays mounted while hidden, so the simulator and canvas position are kept */}
          <div style={{ flex: 1, minHeight: 0, display: tab === 'flow' ? 'block' : 'none' }}>
            <DecisionGraph
              value={value}
              onChange={setValue}
              simulate={simulation}
              panels={[
                {
                  id: 'simulator',
                  title: 'Simulator',
                  icon: <PlayCircleOutlined />,
                  renderPanel: () => (
                    <GraphSimulator
                      defaultRequest={JSON.stringify(
                        { dob: '1990-05-10', isAlcoholic: false, isSmoker: true, isDiabetic: false },
                        null,
                        2,
                      )}
                      onClear={() => setSimulation(undefined)}
                      onRun={async ({ graph, context }) => {
                        // The engine runs in jdm-backend (Vite proxies /api to it, see vite.config.ts)
                        try {
                          const res = await fetch('/api/simulate', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ graph, context }),
                          });
                          const data = await res.json();
                          if (!res.ok) {
                            setSimulation({
                              error: { title: 'Error', message: data.message ?? res.statusText, data: { nodeId: data.nodeId } },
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

          {tab === 'table' && (
            <div style={{ flex: 1, minHeight: 0 }}>
              <TablePanel value={value} onChange={setValue} />
            </div>
          )}

          {/* Preview of the Pricing Rules prototype (also at /rules.html); uses its own saved rules, not this graph */}
          {tab === 'rules' && (
            <div style={{ flex: 1, minHeight: 0 }}>
              <RulesApp embedded />
            </div>
          )}
        </JdmConfigProvider>
      </div>

      {/* Right: the JSON space */}
      {showJson && (
        <div style={{ width: '40%', minWidth: 320 }}>
          <JsonPanel value={value} onApply={setValue} onClose={() => setShowJson(false)} />
        </div>
      )}
    </div>
  );
}

export default App;

const tabStyles: Record<string, React.CSSProperties> = {
  bar: { display: 'flex', gap: 4, padding: '6px 8px 0', borderBottom: '1px solid #ddd', background: '#fafafa' },
  tab: {
    padding: '6px 16px',
    borderWidth: '1px 1px 0',
    borderStyle: 'solid',
    borderColor: 'transparent',
    borderRadius: '6px 6px 0 0',
    background: 'transparent',
    cursor: 'pointer',
    marginBottom: -1,
  },
  active: { background: '#fff', borderColor: '#ddd', fontWeight: 600 },
};
