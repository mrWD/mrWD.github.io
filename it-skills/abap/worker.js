/**
 * The browser's ABAP: the transpiler and its runtime in a worker, so a program that never ends
 * cannot freeze the page — the app terminates the worker and starts another. Messages:
 * `{ id, files, mode, entry }` in, `{ type: 'result', id, output, status, cut, at }` out, and `ready` /
 * `failed` once the library is parsed (seconds). What a run does is runner.js, the same file the
 * phone's WebView and Node load.
 */
/* global importScripts, AbapEngine, AbapRunner, sealPython */
// Before anything a program could reach: this folder and nothing else (seal.js, as Python's worker).
importScripts('seal.js');
// For the runner alone, taken before the seal and out of a program's reach (a closure, no global):
// Safari tells the line of an error only in code loaded as a script (runner.js, `loadModule`).
var createRunner = (function (load) {
  function evaluate(code) {
    var url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    try {
      load(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return function (library, sql) {
    return AbapRunner.create(AbapEngine, library, { sql: sql, evaluate: evaluate });
  };
})(self.importScripts.bind(self));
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
    return createRunner(loaded[0], sql);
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
        self.postMessage({ type: 'result', id: request.id, output: result.output, status: result.status, cut: result.cut, at: result.at });
      },
      function (e) {
        self.postMessage({ type: 'result', id: request.id, error: String(e) });
      },
    );
};
