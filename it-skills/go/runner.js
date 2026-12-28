/**
 * One Go program on the interpreter (yaegi.wasm, runtimes/go), run the same way by every host: the
 * browser's worker (worker.js), the phone's page (go-host.html) and Node's worker thread
 * (scripts/go-worker.cjs). Go's own launcher (wasm_exec.js) starts it; this file decides what the
 * program finds around it and when a run is over (docs/LANGUAGE-PACKS.md):
 *
 *  - A fresh instance per program: nothing of a run is left for the next.
 *  - What Go takes for JavaScript's global is an object of this run's own with what its runtime
 *    asks for and nothing else: an `fs` whose only working call writes to standard output and
 *    error, a `process` with no ids and no folder, a clock that says UTC, the program's files. The
 *    host's own global — its fetch, its page — is never handed to it.
 *  - Output stops at `maxOutput` bytes and the program with it, even one that prints forever: a
 *    call out of a stopped program throws, which unwinds it. Nothing here stops a loop that never
 *    calls out: the host replaces the worker or the page past the program's time.
 *
 * Plain JavaScript, loaded as a script: it defines `GoRunner`.
 */
(function (root) {
  'use strict';

  /** Every other call to the file system: refused, as Go's launcher for browsers refuses them. */
  var CLOSED = 'chmod chown close fchmod fchown fstat fsync ftruncate lchown link lstat mkdir open read readdir readlink rename rmdir stat symlink truncate unlink utimes'.split(' ');

  function refused() {
    var error = new Error('not implemented');
    error.code = 'ENOSYS';
    return error;
  }
  function refuse() {
    throw refused();
  }

  /** The clock's zone: UTC everywhere, so a time prints the same on every device. */
  function ZoneDate() {}
  ZoneDate.prototype.getTimezoneOffset = function () {
    return 0;
  };

  function join(chunks) {
    var size = chunks.reduce(function (n, c) {
      return n + c.length;
    }, 0);
    var out = new Uint8Array(size);
    chunks.reduce(function (at, c) {
      out.set(c, at);
      return at + c.length;
    }, 0);
    return out;
  }

  /**
   * Runs `ask.files` on `module`, the compiled interpreter; `ask.request` is what to do with them
   * (JSON, runtimes/go/main.go), nothing to run main.go. Answers `{ type: 'exit', code }` when the
   * program ended, `'cut'` when it printed past `ask.maxOutput`, `'crash'` with a `message` when
   * the runtime failed; always with its `output`, and with its `memory` in bytes when known.
   */
  function run(Go, module, ask) {
    return new Promise(function (resolve) {
      var decoder = new TextDecoder('utf-8');
      var go = new Go();
      var output = '';
      var size = 0;
      // What an example of a test prints, for package testing to compare (runtimes/go/patch).
      var example = null;
      var memory = null;
      var over = false;

      function finish(result) {
        if (over) return;
        over = true;
        // A goroutine asleep when the program ended must not wake it.
        go._scheduledTimeouts.forEach(function (timer) {
          clearTimeout(timer);
        });
        go._scheduledTimeouts.clear();
        result.output = output + decoder.decode();
        if (memory) result.memory = memory.buffer.byteLength;
        resolve(result);
      }
      function crash(e) {
        finish({ type: 'crash', message: String((e && e.message) || e) });
      }

      var files = {
        constants: { O_WRONLY: -1, O_RDWR: -1, O_CREAT: -1, O_TRUNC: -1, O_APPEND: -1, O_EXCL: -1, O_DIRECTORY: -1 },
        writeSync: function (fd, buf) {
          if (fd !== 1 && fd !== 2) throw refused();
          size += buf.length;
          if (size > ask.maxOutput) {
            finish({ type: 'cut' });
            throw refused();
          }
          if (fd === 1 && example) example.push(buf.slice());
          else output += decoder.decode(buf, { stream: true });
          return buf.length;
        },
        write: function (fd, buf, offset, length, position, callback) {
          if (offset !== 0 || length !== buf.length || position !== null) return callback(refused());
          var n;
          try {
            n = files.writeSync(fd, buf);
          } catch (e) {
            return callback(e);
          }
          callback(null, n);
        },
      };
      CLOSED.forEach(function (name) {
        files[name] = function () {
          arguments[arguments.length - 1](refused());
        };
      });
      function none() {
        return -1;
      }
      var world = {
        Object: Object,
        Array: Array,
        Uint8Array: Uint8Array,
        Date: ZoneDate,
        fs: files,
        process: { pid: -1, ppid: -1, getuid: none, getgid: none, geteuid: none, getegid: none, getgroups: refuse, umask: refuse, cwd: refuse, chdir: refuse },
        path: {
          resolve: function () {
            return Array.prototype.join.call(arguments, '/');
          },
        },
        goFiles: ask.files,
        goRequest: ask.request,
        goExampleStarts: function () {
          example = [];
        },
        goExampleOutput: function () {
          var text = new TextDecoder('utf-8').decode(join(example));
          example = null;
          return text;
        },
      };

      // The launcher gives Go the values it starts with, JavaScript's global the sixth: this run's own instead.
      var values;
      Object.defineProperty(go, '_values', {
        configurable: true,
        get: function () {
          return values;
        },
        set: function (next) {
          if (next[5] !== globalThis) throw new Error("Go's launcher has changed: its global is not where it was");
          next[5] = world;
          values = next;
        },
      });
      var calls = go.importObject.gojs;
      // Go's runtime reports a panic past package os, and its launcher sends that to JavaScript's own global.
      calls['runtime.wasmWrite'] = function (sp) {
        var at = sp >>> 0;
        function int64(from) {
          return go.mem.getUint32(from, true) + go.mem.getInt32(from + 4, true) * 4294967296;
        }
        files.writeSync(int64(at + 8), new Uint8Array(memory.buffer, int64(at + 16), go.mem.getInt32(at + 24, true)));
      };
      // Every way out of the program: closed once the run is over.
      Object.keys(calls).forEach(function (name) {
        var call = calls[name];
        calls[name] = function (sp) {
          if (over) throw refused();
          return call(sp);
        };
      });
      // Go wakes here when a timer rings, outside of anything that would catch its failure.
      var resume = go._resume;
      go._resume = function () {
        if (over) return;
        try {
          resume.call(go);
        } catch (e) {
          crash(e);
        }
      };

      go.argv = ['main'];
      go.env = {};
      go.exit = function (code) {
        finish({ type: 'exit', code: code });
      };
      // Every goroutine waits and no timer can wake one: Go is told so and reports the deadlock,
      // as its launcher for Node does when the event loop runs dry.
      var later = typeof setImmediate === 'function' ? setImmediate : setTimeout;
      function watch() {
        if (over) return;
        if (go._scheduledTimeouts.size === 0 && !go._pendingEvent) {
          go._pendingEvent = { id: 0 };
          go._resume();
        }
        later(watch, 0);
      }
      WebAssembly.instantiate(module, go.importObject)
        .then(function (instance) {
          memory = instance.exports.mem;
          var ran = go.run(instance);
          later(watch, 0);
          return ran;
        })
        .catch(crash);
    });
  }

  root.GoRunner = { run: run };
})(typeof globalThis !== 'undefined' ? globalThis : self);
