/**
 * The browser's ABAP: the transpiler and its runtime in a worker, so a program that never ends
 * cannot freeze the page — the app terminates the worker and starts another. Messages:
 * `{ id, files, mode }` in, `{ type: 'result', id, output, status, cut }` out, and `ready` /
 * `failed` once the library is parsed (seconds). What a run does is runner.js, the same file the
 * phone's WebView and Node load.
 */
/* global importScripts, AbapEngine, AbapRunner, sealPython */
// Before anything a program could reach: this folder and nothing else (seal.js, as Python's worker).
importScripts('seal.js');
sealPython(self, new URL('./', self.location.href).href);
importScripts('engine.js', 'runner.js');

function read(name, kind) {
  return fetch(new URL(name, self.location.href)).then(function (r) {
    if (!r.ok) throw new Error(name + ': ' + r.status);
    return kind === 'json' ? r.json() : r.arrayBuffer();
  });
}

var runner = Promise.all([read('library.json', 'json'), read('sql-wasm.wasm', 'bytes')]).then(function (loaded) {
  return AbapEngine.initSqlJs({ wasmBinary: loaded[1] }).then(function (sql) {
    return AbapRunner.create(AbapEngine, loaded[0], { sql: sql });
  });
});

runner.then(
  function () {
    self.postMessage({ type: 'ready' });
  },
  function (e) {
    self.postMessage({ type: 'failed', error: String(e) });
  },
);

self.onmessage = function (event) {
  var request = event.data;
  runner
    .then(function (r) {
      return r.run(request);
    })
    .then(
      function (result) {
        self.postMessage({ type: 'result', id: request.id, output: result.output, status: result.status, cut: result.cut });
      },
      function (e) {
        self.postMessage({ type: 'result', id: request.id, error: String(e) });
      },
    );
};
