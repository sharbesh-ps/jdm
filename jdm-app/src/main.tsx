import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import * as ZenEngineWasm from '@gorules/zen-engine-wasm';
import wasmUrl from '@gorules/zen-engine-wasm/dist/zen_engine_wasm_bg.wasm?url';
import App from './App.tsx';

await ZenEngineWasm.default(wasmUrl);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);