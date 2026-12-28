/**
 * The browser's Go: the interpreter in a worker, so a program that never ends cannot freeze the
 * page — the app terminates the worker and starts another (src/components/GoHost.web.tsx).
 * Messages: first `{ type: 'start', module }`, the compiled interpreter an earlier worker sent, or
 * none; `{ type: 'module', module }` back when this one compiled it, then `ready` or `failed`.
 * After that `{ id, files, request, maxOutput }` in and `{ type: 'result', id, run }` out. What a
 * run does is runner.js, the same file the phone's page and Node load.
 */
/* global importScripts, Go, GoRunner, sealPython */
// Before anything else: this folder and nothing else (seal.js, as Python's worker).
importScripts('seal.js');
sealPython(self, new URL('./', self.location.href).href);
importScripts('wasm_exec.js', 'runner.js');

function compile() {
  var url = new URL('yaegi.wasm', self.location.href);
  function whole() {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('yaegi.wasm: ' + r.status);
      return r.arrayBuffer().then(function (bytes) {
        return WebAssembly.compile(bytes);
      });
    });
  }
  // Compiled while it downloads; a server that names another type for the file gets the longer way.
  return WebAssembly.compileStreaming ? WebAssembly.compileStreaming(fetch(url)).catch(whole) : whole();
}

var ready = null;

self.onmessage = function (event) {
  var message = event.data;
  if (message.type === 'start') {
    ready = message.module ? Promise.resolve(message.module) : compile();
    ready.then(
      function (module) {
        if (!message.module) self.postMessage({ type: 'module', module: module });
        self.postMessage({ type: 'ready' });
      },
      function (e) {
        self.postMessage({ type: 'failed', error: String((e && e.message) || e) });
      },
    );
    return;
  }
  ready
    .then(function (module) {
      return GoRunner.run(Go, module, message);
    })
    .then(function (run) {
      self.postMessage({ type: 'result', id: message.id, run: run });
    });
};
