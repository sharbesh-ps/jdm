import { useCallback, useEffect, useState } from 'react';
import { JdmConfigProvider } from '@gorules/jdm-editor';
import '@gorules/jdm-editor/dist/style.css';
import './rules.css';
import { Alert, Input, Layout, Space, Tabs, Tag, Typography } from 'antd';
import { api, getUser, setUser, type Action, type Rule } from './api';
import RulesList from './RulesList';
import RuleEditor from './RuleEditor';
import QuoteTester from './QuoteTester';
import RulesSimulator from './RulesSimulator';

/** embedded: shown inside the original editor's tab (no page header, fills its container). */
export default function RulesApp({ embedded = false }: { embedded?: boolean }) {
  const [rules, setRules] = useState<Rule[]>();
  const [actions, setActions] = useState<Action[]>([]);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState<string>();
  const [tab, setTab] = useState('rules');
  const [user, setUserState] = useState(getUser);

  const reload = useCallback(async () => {
    try {
      const [r, a] = await Promise.all([api.rules(), api.actions()]);
      setRules(r);
      setActions(a);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    // Initial load from the backend; reload() only sets state after the fetch resolves
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
  }, [reload]);

  const replace = (saved: Rule) => setRules((rs) => rs?.map((r) => (r.id === saved.id ? saved : r)));
  const open = rules?.find((r) => r.id === openId);
  const products = [...new Set(rules?.map((r) => r.product) ?? [])];

  return (
    <Layout style={{ height: embedded ? '100%' : '100vh' }}>
      {!embedded && (
        <Layout.Header
          style={{
            background: '#fff',
            borderBottom: '1px solid #f0f0f0',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            paddingInline: 16,
          }}
        >
          <Typography.Title level={5} style={{ margin: 0 }}>
            Pricing Rules
          </Typography.Title>
          <Tag color="orange">prototype</Tag>
          <Typography.Link href="/">← Original editor</Typography.Link>
          <Space style={{ marginLeft: 'auto' }}>
            <Typography.Text type="secondary">Your name</Typography.Text>
            <Input
              aria-label="Your name"
              value={user}
              placeholder="shown as 'Last updated'"
              style={{ width: 200 }}
              onChange={(e) => {
                setUserState(e.target.value);
                setUser(e.target.value);
              }}
            />
          </Space>
        </Layout.Header>
      )}

      {error && (
        <Alert
          type="error"
          banner
          message={
            <>
              {error}. Is jdm-backend running? (<code>cd jdm-backend && npm run dev</code>)
            </>
          }
        />
      )}

      <Layout.Content style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <JdmConfigProvider>
          {open ? (
            <RuleEditor rule={open} actions={actions} onBack={() => setOpenId(undefined)} onSaved={replace} />
          ) : (
            <Tabs
              activeKey={tab}
              onChange={setTab}
              tabBarStyle={{ paddingInline: 16, marginBottom: 0, background: '#fff' }}
              style={{ height: '100%' }}
              className="rules-tabs"
              items={[
                {
                  key: 'rules',
                  label: 'Rules',
                  children: (
                    <div
                      style={{
                        display: 'flex',
                        gap: 16,
                        padding: 16,
                        flexWrap: 'wrap',
                        alignItems: 'flex-start',
                        overflow: 'auto',
                        height: '100%',
                      }}
                    >
                      <div style={{ flex: 3, minWidth: 560 }}>
                        <RulesList rules={rules} onOpen={setOpenId} onChanged={replace} onError={setError} />
                      </div>
                      <div style={{ flex: 2, minWidth: 340 }}>
                        <QuoteTester products={products} />
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'simulator',
                  label: 'Simulator',
                  // Rebuilt each time the tab opens, so it always uses the latest saved rules
                  children: tab === 'simulator' && rules ? <RulesSimulator rules={rules} products={products} /> : null,
                },
              ]}
            />
          )}
        </JdmConfigProvider>
      </Layout.Content>
    </Layout>
  );
}
