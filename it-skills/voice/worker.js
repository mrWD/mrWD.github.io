/**
 * The browser's neural voice (#11): Supertonic 3 on onnxruntime-web in a module worker, so 8
 * flow-matching steps per sentence never hold up the page. The model comes from the app's own
 * Cache Storage (src/components/listen/neural/files.web.ts downloads and checks it); nothing is
 * fetched from anywhere else. WebGPU where the browser has it, WebAssembly otherwise.
 *
 * Messages in: `{ type: 'load', cache, files: { part: url }, wasmOnly }`, `{ type: 'synthesize', id, text,
 * lang, voice, speed }`, `{ type: 'stop', id }`. Out: `loaded` (with the backend and the
 * milliseconds), `failed`, `chunk` (`audio`, a Float32Array, transferred), `done`, `error`.
 * Syntheses run one after another: the sessions are not shared between two runs.
 */
import * as ort from '../onnx/ort.webgpu.min.mjs';
import { chunkText, maxChunk, parseStyle, synthesizeChunk } from './supertonic.js';

ort.env.wasm.wasmPaths = new URL('../onnx/', import.meta.url).href;
// Its notes on which nodes run where are warnings, not errors: the console shows only errors.
ort.env.logLevel = 'error';
// Several threads need a cross-origin isolated page, which GitHub Pages cannot make: one thread then.
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;

let model = null;
let backend = 'wasm';
const stopped = new Set();
let queue = Promise.resolve();

async function load({ cache, files, wasmOnly }) {
  const started = performance.now();
  const store = await caches.open(cache);
  const bytes = async (part) => {
    const hit = await store.match(files[part]);
    if (!hit) throw new Error(`The model's ${part} is not in the cache`);
    return new Uint8Array(await hit.arrayBuffer());
  };
  const json = async (part) => JSON.parse(new TextDecoder().decode(await bytes(part)));
  const session = async (part) => {
    const data = await bytes(part);
    if (navigator.gpu && !wasmOnly) {
      try {
        const s = await ort.InferenceSession.create(data, { executionProviders: ['webgpu'], graphOptimizationLevel: 'all' });
        backend = 'webgpu';
        return s;
      } catch {
        backend = 'wasm';
      }
    }
    return ort.InferenceSession.create(data, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  };
  const loaded = {
    cfg: await json('config'),
    indexer: await json('indexer'),
    styles: { F1: parseStyle(await json('F1')), M1: parseStyle(await json('M1')) },
    dp: await session('durationPredictor'),
    textEncoder: await session('textEncoder'),
    vectorEstimator: await session('vectorEstimator'),
    vocoder: await session('vocoder'),
  };
  model = loaded;
  return { backend, ms: Math.round(performance.now() - started) };
}

async function synthesize({ id, text, lang, voice, speed }) {
  if (!model) throw new Error('The model is not loaded');
  const style = model.styles[voice];
  if (!style) throw new Error(`Unknown voice ${voice}`);
  for (const chunk of chunkText(text, maxChunk(lang))) {
    if (stopped.has(id)) break;
    const audio = await synthesizeChunk(ort, model, style, chunk, lang, speed, undefined, () => stopped.has(id));
    if (!audio || stopped.has(id)) break;
    self.postMessage({ type: 'chunk', id, audio, sampleRate: model.cfg.ae.sample_rate }, [audio.buffer]);
  }
  stopped.delete(id);
  self.postMessage({ type: 'done', id });
}

self.onmessage = (event) => {
  const message = event.data;
  if (message.type === 'stop') {
    stopped.add(message.id);
    return;
  }
  if (message.type === 'load') {
    queue = queue.then(() =>
      load(message).then(
        (info) => self.postMessage({ type: 'loaded', ...info }),
        (e) => self.postMessage({ type: 'failed', error: String(e && e.message ? e.message : e) }),
      ),
    );
    return;
  }
  if (message.type === 'synthesize') {
    queue = queue.then(() =>
      synthesize(message).catch((e) => {
        stopped.delete(message.id);
        self.postMessage({ type: 'error', id: message.id, error: String(e && e.message ? e.message : e) });
      }),
    );
  }
};
