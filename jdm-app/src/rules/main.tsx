// Entry point for the Pricing Rules prototype (rules.html).
// Kept apart from the main editor (index.html → src/main.tsx) so both can be compared.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import * as ZenEngineWasm from '@gorules/zen-engine-wasm';
import wasmUrl from '@gorules/zen-engine-wasm/dist/zen_engine_wasm_bg.wasm?url';
import RulesApp from './RulesApp.tsx';

await ZenEngineWasm.default(wasmUrl);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RulesApp />
  </StrictMode>,
);
