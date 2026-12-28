/**
 * How the app runs ABAP — one file every host loads: the browser's worker (worker.js), the
 * phone's WebView (abap-host.html) and Node (scripts/abap-pack-node.ts). ABAP has no compiler
 * outside an SAP system; the app runs it on the abaplint transpiler (ABAP to JavaScript, MIT), as
 * the toolchain check does (scripts/abap-worker.mjs, docs/language-runtimes/abap.md), and prints
 * what that check prints, line for line.
 *
 * What a host gives it (scripts/build-abap-runtime.mjs makes both):
 *  - the engine (engine.js, `AbapEngine`): abaplint's parser and type checker, the transpiler's
 *    parts that turn one object into JavaScript, the runtime, and the SQLite client;
 *  - `evaluate`, which loads a text as a script, where the engine may be WebKit (`loadModule`);
 *  - the library (library.json): the standard classes (open-abap-core) and the app's own
 *    (runtimes/abap/src — the console of a class run, the training tables) as ABAP sources, for
 *    the type checker, and already transpiled, so that a run transpiles only the learner's files;
 *    the training database's tables and rows.
 *
 * The library is parsed once, when the host starts (seconds); a run then checks and transpiles
 * the learner's files alone, and runs them with a library of its own: every module is evaluated
 * anew with a new runtime and a new database, so nothing — a static attribute, a row — passes
 * from one run to the next (docs/LANGUAGE-PACKS.md, rule 3). A program that never ends is the
 * host's to stop: it replaces the worker or the WebView.
 *
 * A request is `{ files: { name: source }, mode: 'run' | 'test' | 'check', entry }`; the result is
 * `{ output, status, cut, at }`. Status: 0; 1 for the program's own failure (a syntax error as
 * `file:line: message`, an uncaught exception as `Runtime error: uncaught exception CX_…`, a failed
 * test); 3 when the transpiler does not run a construct (`not supported by the transpiler: …`) —
 * the runtime's failure, never the learner's. `cut`: the program printed past the limit and was
 * stopped. `at`: `{ file, line }`, the learner's line a runtime error or the first failed test
 * comes from, when it is known (`placeOf`) — beside the output, which stays the check's. `entry`:
 * the file whose program to run, when there are several. Plain JavaScript, loaded as a script: it
 * defines `AbapRunner`.
 */
(function (root) {
  'use strict';

  var AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  /** The most a run may print, in characters: as Python's limit (src/engine/runners/abap.ts). */
  var OUTPUT_LIMIT = 1024 * 1024;
  var UNSUPPORTED = 3;

  /** A run that printed past the limit is stopped by this, thrown from the console. */
  function OutputCut() {}

  /**
   * A transpiled module as a function of the run's loader, exports and runtime: its `await
   * import("./x.mjs")` asks the loader, its `export {…}` fills the exports. The transpiler writes
   * every module in these few forms (`await import` of a module, a Node module inside a method of
   * the library's network and hashing classes, `export {…}`, a program's `export async function`).
   * Every line of the module stays the line it was, for the map back to the ABAP. `own`: a
   * learner's module, whose RAISE statements say where they stand.
   */
  function compileModule(name, code, own, evaluate) {
    var exported = [];
    if (own) code = markRaises(code);
    var body = code
      .replace(/\bawait import\((["'])([^"']+)\1\)/g, function (_m, _q, spec) {
        return 'await __import(' + JSON.stringify(spec) + ')';
      })
      .replace(/\bimport\.meta\.url\b/g, JSON.stringify('abap:///' + name))
      .replace(/^export \{([^}]*)\};?[ \t]*$/gm, function (_m, names) {
        return 'Object.assign(__exports, {' + names + '});';
      })
      .replace(/^export (async function|function|class|const|let) ([\w$]+)/gm, function (_m, kind, id) {
        exported.push(id);
        return kind + ' ' + id;
      });
    if (exported.length) body += '\nObject.assign(__exports, {' + exported.join(', ') + '});';
    return (evaluate && loadModule(body, evaluate)) || new AsyncFunction('__import', '__exports', 'abap', '__raised', body + '\n//# sourceURL=' + SOURCE + name);
  }

  /**
   * WebKit (an iPhone's WebView, Safari) tells the place of a frame only in code that was loaded as
   * a script: a function made from its text is a bare name in its stacks. There the host lends
   * `evaluate`, which loads a text as a script, and a learner's module is loaded so. Every such
   * script has the page's address, so the module is told by its lines: it is pushed down by
   * `SCRIPT_LINES` for each module loaded before it. Null when the engine refuses the text.
   */
  function loadModule(body, evaluate) {
    var base = SCRIPT_LINES * (scripts.length + 1);
    try {
      evaluate('\n'.repeat(base - 1) + 'globalThis.__abapModule = async function (__import, __exports, abap, __raised) {\n' + body + '\n};');
      return root.__abapModule || null;
    } catch (e) {
      return null;
    } finally {
      delete root.__abapModule;
    }
  }

  /** More lines than any script of the runtime has. */
  var SCRIPT_LINES = 100000;
  /** The learner's modules of this run loaded as scripts, by name, in order. */
  var scripts = [];

  /** The name a module's code is compiled under, and so the file its stack frames name. */
  var SOURCE = 'abap:///';

  /**
   * Every RAISE of a learner's module (`throw …;` on a line of its own, never the `throw e;` that
   * passes an exception on from a CATCH) tells `__raised` its generated line: an exception object
   * may be made long before it is raised, so its stack does not say where RAISE stands.
   */
  function markRaises(code) {
    return code
      .split('\n')
      .map(function (text, i) {
        var m = /^(\s*)throw (.+);$/.exec(text);
        return m && m[2] !== 'e' ? m[1] + 'throw __raised(' + m[2] + ', ' + (i + 1) + ');' : text;
      })
      .join('\n');
  }

  /**
   * The places of a stack that are in transpiled modules, nearest first. V8 writes
   * `at half (abap:///zlesson.prog.mjs:41:12)`; WebKit `half@file:///…/abap-host.html:200039:12` for
   * a module loaded as a script (`loadModule`), here with its own line. A class's JavaScript
   * constructor is left out: for an exception of the learner's own class WebKit counts it in, and
   * it is no line of the learner's.
   */
  function frames(stack) {
    var out = [];
    String(stack || '')
      .split('\n')
      .forEach(function (text) {
        var m = /abap:\/\/\/(.+?):(\d+)(?::\d+)?\)?\s*$/.exec(text);
        if (m && !/^\s*at new /.test(text)) out.push({ module: m[1], line: Number(m[2]) - headLines });
        var s = m ? null : /^(?:async )?([#\w$]*)@.*?:(\d{6,})(?::\d+)?\s*$/.exec(text);
        var name = s && scripts[Math.floor(Number(s[2]) / SCRIPT_LINES) - 1];
        if (name) out.push({ fn: s[1], module: name, line: Number(s[2]) % SCRIPT_LINES });
      });
    return out;
  }

  /** Lines the engine counts before a function's body made from its text, measured once: two by the specification. */
  var headLines = 0;
  /** Whether the engine tells the place of code in a function made from its text (WebKit does not). */
  var placed = false;
  (function () {
    try {
      new Function('throw new Error("probe");\n//# sourceURL=' + SOURCE + 'probe')();
    } catch (e) {
      var at = frames(e.stack)[0];
      placed = !!at;
      headLines = at ? at.line - 1 : 2;
    }
  })();

  /** The abapGit name a file of a lesson stands for, from its code when its name does not say. */
  function objectFile(name, code) {
    if (/^[\w/]+\.(prog|clas|intf|tabl|dtel|ttyp|fugr|msag|ddls|bdef)(\.[\w]+)?\.(abap|xml|asddls|asbdef)$/i.test(name)) return name.toLowerCase();
    var cls = /^\s*CLASS\s+([\w/]+)\s+DEFINITION\b[^.]*\bPUBLIC\b/im.exec(code);
    if (cls) return cls[1].toLowerCase() + '.clas.abap';
    var intf = /^\s*INTERFACE\s+([\w/]+)\s+PUBLIC\b/im.exec(code);
    if (intf) return intf[1].toLowerCase() + '.intf.abap';
    var report = /^\s*(?:REPORT|PROGRAM)\s+([\w/]+)/im.exec(code);
    return (report ? report[1].toLowerCase() : 'zlesson') + '.prog.abap';
  }

  /**
   * What the transpiler left for run time (`transpiler todo, GROUP BY`, `Void type: todoGroupBy`,
   * `RETRY, not supported`): a construct the runtime cannot run, never the learner's error.
   */
  function unsupported(e) {
    return !(e && e.me) && /todo|not supported|Void type/i.test(String((e && e.message) || e));
  }

  /** How a runtime error reads: an exception no CATCH took, by its class, or the runtime's own error. */
  function dump(e) {
    if (unsupported(e)) return 'not supported by the transpiler: ' + String((e && e.message) || e);
    if (e && e.me && e.constructor && e.constructor.name) return 'Runtime error: uncaught exception ' + e.constructor.name.toUpperCase();
    return 'Runtime error: ' + String((e && e.message) || e);
  }

  /** What a failed test says: the assertion's message and the values it compared. */
  function failure(e) {
    function v(x) {
      return x && typeof x.get === 'function' ? String(x.get()) : undefined;
    }
    if (e && e.constructor && e.constructor.name === 'kernel_cx_assert') {
      // Without a msg of the test's own, open-abap fills one in (`Expected '11', got '10'`): the values say it.
      var msg = (v(e.msg) || '').trim().replace(/^Expected '.*', got '.*'$/s, '');
      var act = v(e.actual);
      var exp = v(e.expected);
      // fail( ) and assert_true( ) compare nothing: the attributes are there, empty.
      var values = act || exp ? 'expected ' + (exp || '') + ', actual ' + (act || '') : '';
      return [msg, values].filter(Boolean).join(' — ') || 'assertion failed';
    }
    return dump(e).replace(/^Runtime error: /, '');
  }

  /** The transpiler's own rules for the type checker (its Validation), once. */
  function checkerConfig(E) {
    var config = JSON.parse(JSON.stringify(E.config));
    config.rules.check_syntax = true;
    config.rules.forbidden_identifier.check = ['^unique\\d+$'];
    config.rules.implement_methods = true;
    config.syntax.version = E.abaplint.Version.OpenABAP;
    return new E.abaplint.Config(JSON.stringify(config));
  }

  function create(E, library, options) {
    var sql = options.sql;
    // Lent by a host whose engine may be WebKit, used only where it is (`loadModule`).
    var evaluate = placed ? undefined : options.evaluate;
    var outputLimit = options.outputLimit || OUTPUT_LIMIT;
    // With its source maps: they lead from a runtime error back to the learner's line (`placeOf`).
    var transpilerOptions = { ignoreSourceMap: false, addCommonJS: true, unknownTypes: 'compileError', sharedTypeFactories: true };
    // A learner's method may be many of the library's calls away from where an error was made (V8 keeps ten).
    Error.stackTraceLimit = 100;

    var reg = new E.abaplint.Registry(checkerConfig(E));
    var libraryFiles = new Set();
    library.sources.forEach(function (f) {
      libraryFiles.add(f.filename);
      reg.addDependency(new E.abaplint.MemoryFile(f.filename, f.contents));
    });
    reg.parse();

    var compiled = new Map();
    Object.keys(library.modules).forEach(function (name) {
      compiled.set(name, compileModule(name, library.modules[name]));
    });
    var learnerFiles = [];

    /** «MODIFY itab FROM wa» and «MODIFY itab» are not ambiguous when itab is an internal table (the transpiler's Validation). */
    function internalModify(issue, scopes) {
      var file = reg.getFileByName(issue.getFilename());
      var obj = file ? reg.findObjectForFile(file) : undefined;
      if (!(obj instanceof E.abaplint.ABAPObject)) return false;
      var abapFile = obj.getABAPFileByName(issue.getFilename());
      var statement = abapFile && abapFile.getStatements().find(function (s) {
        return s.getStart().equals(issue.getStart());
      });
      var token = statement && statement.getTokens()[1];
      if (!statement || !token || statement.getFirstToken().getStr().toUpperCase() !== 'MODIFY' || token.getStr().toUpperCase() === 'TABLE') return false;
      var spaghetti = scopes.get(obj);
      if (!spaghetti) {
        spaghetti = new E.abaplint.SyntaxLogic(reg, obj).run().spaghetti;
        scopes.set(obj, spaghetti);
      }
      var scope = spaghetti.lookupPosition(token.getStart(), issue.getFilename());
      var variable = scope && scope.findVariable(token.getStr());
      return !!variable && variable.getType() instanceof E.abaplint.BasicTypes.TableType;
    }

    /** The library's files a lesson's file of the same name stood in for, in the last run. */
    var shadowed = [];

    /** The learner's files in the registry in place of the last run's; their issues, or their modules. */
    function transpile(project) {
      learnerFiles.forEach(function (f) {
        reg.removeFile(f);
      });
      learnerFiles = [];
      shadowed.forEach(function (source) {
        reg.addDependency(new E.abaplint.MemoryFile(source.filename, source.contents));
      });
      shadowed = [];
      project.forEach(function (p) {
        // A file of the lesson in place of the library's own: the library's goes for this run.
        if (libraryFiles.has(p.filename)) {
          reg.removeFile(reg.getFileByName(p.filename));
          shadowed.push(library.sources.find(function (f) {
            return f.filename === p.filename;
          }));
        }
        var f = new E.abaplint.MemoryFile(p.filename, p.contents);
        reg.addFile(f);
        learnerFiles.push(f);
      });
      var scopes = new Map();
      var issues = reg.findIssues().filter(function (i) {
        return i.getKey() !== 'ambiguous_statement' || !internalModify(i, scopes);
      });
      if (issues.length) return { issues: issues };
      var layout = new E.OutputLayout(reg);
      var seen = new Set();
      var modules = new Map();
      var maps = new Map();
      scripts = [];
      var ddic = false;
      var O = E.abaplint.Objects;
      learnerFiles.forEach(function (f) {
        var obj = reg.findObjectForFile(f);
        if (!obj || seen.has(obj)) return;
        seen.add(obj);
        E.UniqueIdentifier.reset();
        E.UniqueIdentifier.resetIndexBackup();
        // As the transpiler's run dispatches them; a CDS view is a view in the database, no module.
        var made;
        if (obj instanceof E.abaplint.ABAPObject) made = new E.HandleABAP(transpilerOptions, layout).runObject(obj, reg);
        else if (obj instanceof O.Table) made = new E.HandleTable(transpilerOptions).runObject(obj, reg);
        else if (obj instanceof O.View) made = new E.HandleView(transpilerOptions).runObject(obj, reg);
        else if (obj instanceof O.DataElement) made = new E.HandleDataElement(transpilerOptions).runObject(obj, reg);
        else if (obj instanceof O.TableType) made = new E.HandleTableType(transpilerOptions).runObject(obj, reg);
        // Anything else (a behavior definition, a message class) makes no module, as in the transpiler's run.
        else made = [];
        if (obj instanceof O.Table || obj instanceof O.View || obj instanceof O.DataDefinition) ddic = true;
        made.forEach(function (o) {
          var name = layout.file(o.object, o.filename);
          modules.set(name, compileModule(name, o.chunk.getCode(), true, evaluate));
          scripts.push(name);
          maps.set(name, o.chunk.mappings);
        });
      });
      // A table or view of the lesson's own: the database is made from the registry, as the transpiler makes it.
      var schema = ddic ? new E.DatabaseSetup(reg).run(transpilerOptions).schemas.sqlite : library.schema;
      return { modules: modules, maps: maps, schema: schema };
    }

    /**
     * The ABAP file and row a generated line of a learner's module comes from: where its statement
     * begins. A statement starts a line of the module, so the mappings of that line — or, for a
     * line without any, of the nearest one before it — are inside the statement, and abaplint knows
     * where that begins (in a chain — `DATA: a, b` — every part begins at its first word, so there
     * the mapped row stands). The column is not asked: engines count it differently.
     */
    function original(mappings, line) {
      var best;
      (mappings || []).forEach(function (m) {
        var at = m.generated.line;
        if (at > line || (best && at < best.generated.line)) return;
        if (!best || at > best.generated.line || m.original.line < best.original.line) best = m;
      });
      if (!best) return undefined;
      var row = best.original.line;
      var file = reg.getFileByName(best.source);
      var obj = file && reg.findObjectForFile(file);
      var abapFile = obj instanceof E.abaplint.ABAPObject ? obj.getABAPFileByName(best.source) : undefined;
      var place = new E.abaplint.Position(row, best.original.column + 1);
      var statement = abapFile && abapFile.getStatements().find(function (s) {
        return !s.getColon() && !place.isBefore(s.getStart()) && !place.isAfter(s.getEnd());
      });
      return { filename: best.source, row: statement ? statement.getStart().getRow() : row };
    }

    /**
     * Where in the learner's ABAP an error comes from, `{ file, line }`: the RAISE that raised it,
     * else the nearest of the learner's lines on its stack — a division in their method, their call
     * of a standard class that failed inside. Undefined when neither says: JavaScriptCore keeps no
     * frames across an `await`. `raises`: what the run's RAISE statements told of themselves.
     */
    function placeOf(e, own, project, raises) {
      if (!e || typeof e !== 'object') return undefined;
      var found = raises.get(e);
      if (!found) {
        var classes = new Set();
        for (var c = e.constructor; typeof c === 'function' && c.name; c = Object.getPrototypeOf(c)) classes.add(c.name);
        found = frames(e.stack).find(function (f) {
          return own.modules.has(f.module) && !classes.has(f.fn);
        });
      }
      var at = found && original(own.maps.get(found.module), found.line);
      var file = at && project.find(function (p) {
        return p.filename === at.filename.toLowerCase();
      });
      return file ? { file: file.name, line: Math.max(1, at.row - file.shift) } : undefined;
    }

    /** Every module of the library and the learner's, evaluated anew for this run's runtime. */
    async function instantiate(abap, own, raises) {
      var cache = new Map();
      function load(spec) {
        var key = decodeURIComponent(String(spec).replace(/^\.\//, ''));
        var loaded = cache.get(key);
        if (loaded) return loaded;
        var fn = own.get(key) || compiled.get(key);
        // A Node module (crypto, http, zlib): the library's network and hashing classes reach for one.
        if (!fn) return Promise.reject(new Error(/\.mjs$/.test(key) ? 'module not found: ' + key : key + ' is not available to a program here'));
        var exports = {};
        loaded = fn(load, exports, abap, function (e, line) {
          if (e && typeof e === 'object') raises.set(e, { module: key, line: line });
          return e;
        }).then(function () {
          return exports;
        });
        cache.set(key, loaded);
        return loaded;
      }
      for (var i = 0; i < library.order.length; i++) await load(library.order[i]);
      for (var key of own.keys()) await load(key);
      return load;
    }

    /** A new runtime whose console stops the program past the output limit, and its database. */
    async function runtime(schema) {
      var console = new E.MemoryConsole();
      var state = { cut: false };
      var add = console.add.bind(console);
      console.add = function (data) {
        if (state.cut) throw new OutputCut();
        if (console.get().length + String(data).length > outputLimit) {
          add(String(data).slice(0, Math.max(0, outputLimit - console.get().length)));
          state.cut = true;
          throw new OutputCut();
        }
        add(data);
      };
      var abap = new E.runtime.ABAP({ console: console });
      // The runtime's own code and the SQLite client read it as a global, as the transpiler's init does.
      root.abap = abap;
      var db = new E.SQLiteDatabaseClient();
      db.sqlite = new sql.Database();
      abap.context.databaseConnections.DEFAULT = db;
      var sy = abap.builtin.sy.get();
      if (sy.dbsys) sy.dbsys.set(db.name);
      await db.execute(schema);
      if (library.data) await db.execute(library.data);
      return { abap: abap, state: state };
    }

    async function runProgram(abap, load, files, entry) {
      // The file asked for, else the first program, else the first class that is a console application.
      var project = entry === undefined ? files : files.filter(function (p) {
        return p.name === entry;
      });
      var prog = project.find(function (p) {
        return /\.prog\.abap$/.test(p.filename);
      });
      if (prog) {
        var mod = await load(prog.filename.replace(/\.abap$/, '.mjs'));
        await mod.$main();
        return;
      }
      var classrun = project.find(function (p) {
        return /\.clas\.abap$/.test(p.filename) && /INTERFACES\s+if_oo_adt_classrun\s*\./i.test(p.contents);
      });
      if (!classrun) throw new NothingToRun('nothing to run: neither a REPORT nor a class that implements IF_OO_ADT_CLASSRUN');
      var cls = abap.Classes[classrun.filename.split('.')[0].toUpperCase()];
      var out = await new abap.Classes.CL_APP_CLASSRUN_OUT().constructor_();
      var app = await new cls().constructor_();
      await app.if_oo_adt_classrun$main({ out: out });
    }

    /** Every test method of every test class: one line each and a summary. */
    async function runTests(load, project, place) {
      var lines = [];
      var at;
      var failed = 0;
      var total = 0;
      for (var p of project) {
        var isTests = /\.clas\.testclasses\.abap$/.test(p.filename) || (/\.prog\.abap$/.test(p.filename) && /FOR\s+TESTING/i.test(p.contents));
        if (!isTests) continue;
        var mod = await load(p.filename.replace(/\.abap$/, '.mjs'));
        var abapFile = reg.findObjectForFile(reg.getFileByName(p.filename)).getABAPFileByName(p.filename);
        for (var def of abapFile.getInfo().listClassDefinitions()) {
          if (!def.isForTesting) continue;
          var cls = mod[def.name.toLowerCase()];
          if (!cls) continue;
          if (cls.class_setup) await cls.class_setup();
          for (var m of def.methods.filter(function (x) { return x.isForTesting; })) {
            total++;
            var id = def.name.toUpperCase() + '->' + m.name.toUpperCase();
            try {
              var t = await new cls().constructor_();
              var own = t.FRIENDS_ACCESS_INSTANCE;
              // As the transpiler's own test runner calls them: a private method is reached through its friends' access.
              var call = async function (n) {
                return t[n] ? t[n]() : own && own[n] ? own[n]() : undefined;
              };
              await call('setup');
              await own[m.name.toLowerCase()]();
              await call('teardown');
              lines.push('PASS ' + id);
            } catch (e) {
              if (e instanceof OutputCut) throw e;
              failed++;
              if (failed === 1) at = place(e);
              lines.push('FAIL ' + id + ': ' + failure(e));
            }
          }
          if (cls.class_teardown) await cls.class_teardown();
        }
      }
      if (!total) throw new NothingToRun('no test method (FOR TESTING) to run');
      lines.push(total + ' test' + (total === 1 ? '' : 's') + ', ' + failed + ' failed');
      return { lines: lines, failed: failed, at: at };
    }

    function NothingToRun(message) {
      this.message = message;
    }

    function withPlace(result, at) {
      if (at) result.at = at;
      return result;
    }

    async function run(request) {
      var mode = request.mode || 'run';
      var project = Object.keys(request.files || {})
        .filter(function (name) {
          return /\.(abap|xml|asddls|asbdef)$/i.test(name) || !/\.\w+$/.test(name);
        })
        .map(function (name) {
          var contents = request.files[name];
          var filename = objectFile(name.split('/').pop(), contents);
          // A report needs its REPORT statement for abaplint; a lesson's program may start without one.
          var prog = /\.prog\.abap$/.test(filename) && !/^\s*(REPORT|PROGRAM)\b/im.test(contents);
          return { name: name, filename: filename, contents: prog ? 'REPORT ' + filename.split('.')[0] + '.\n' + contents : contents, shift: prog ? 1 : 0 };
        })
        // By name, as the check reads a folder: which program runs, when there are two, is the same.
        .sort(function (a, b) {
          return a.filename < b.filename ? -1 : a.filename > b.filename ? 1 : 0;
        });
      if (!project.length) return { output: 'no ABAP file to run\n', status: UNSUPPORTED };
      // `WRITE '@KERNEL …'` is the library's way to write JavaScript inside ABAP; from a learner it
      // would run anything the host can (an SAP system prints the text). Only the library may.
      var kernel = project.find(function (p) {
        return /'@KERNEL\s/i.test(p.contents);
      });
      if (kernel) return { output: 'not supported by the transpiler: @KERNEL in ' + kernel.filename + '\n', status: UNSUPPORTED };

      var t;
      try {
        t = transpile(project);
      } catch (e) {
        // The transpiler declining a construct (`CorrespondingBodyTranspiler, todo, …`): the runtime's failure.
        return { output: 'not supported by the transpiler: ' + String((e && e.message) || e).trim() + '\n', status: UNSUPPORTED };
      }
      if (t.issues) {
        var shift = {};
        project.forEach(function (p) {
          shift[p.filename] = p.shift;
        });
        var text = t.issues
          .map(function (i) {
            return i.getFilename() + ':' + (i.getStart().getRow() - (shift[i.getFilename()] || 0)) + ': ' + i.getMessage();
          })
          .join('\n');
        return { output: text + '\n', status: 1 };
      }
      // `check` is the syntax check alone: what an editor's activation would refuse.
      if (mode === 'check') return { output: '', status: 0 };

      var r;
      try {
        r = await runtime(t.schema);
      } catch (e) {
        return { output: 'the ABAP runtime did not start: ' + String((e && e.message) || e) + '\n', status: UNSUPPORTED };
      }
      var abap = r.abap;
      var printed = function () {
        return abap.console.get();
      };
      var raises = new WeakMap();
      var place = function (e) {
        return placeOf(e, t, project, raises);
      };
      try {
        var load = await instantiate(abap, t.modules, raises);
        if (mode === 'test') {
          var tests = await runTests(load, project, place);
          return withPlace({ output: printed() + (printed() ? '\n' : '') + tests.lines.join('\n') + '\n', status: tests.failed ? 1 : 0 }, tests.at);
        }
        await runProgram(abap, load, project, request.entry);
        return { output: printed() + (printed() ? '\n' : ''), status: 0 };
      } catch (e) {
        if (e instanceof OutputCut || r.state.cut) return { output: printed(), status: 1, cut: true };
        if (e instanceof NothingToRun) return { output: printed() + e.message + '\n', status: UNSUPPORTED };
        return withPlace({ output: printed() + '\n' + dump(e) + '\n', status: unsupported(e) ? UNSUPPORTED : 1 }, place(e));
      } finally {
        if (root.abap === abap) root.abap = undefined;
      }
    }

    return { run: run };
  }

  root.AbapRunner = { create: create, objectFile: objectFile, OUTPUT_LIMIT: OUTPUT_LIMIT, UNSUPPORTED: UNSUPPORTED };
})(typeof globalThis !== 'undefined' ? globalThis : self);
