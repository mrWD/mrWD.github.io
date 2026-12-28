"""
Django between two runs (from build 26): the Python half of runner.js for programs that import it.

A new `python` starts with an empty Django: no settings, no models, no database. Here one
interpreter serves every run, so what a program leaves in Django has to go. Importing Django
again each time would do it, but takes seconds, and the old copy stays in memory. So its core
stays loaded, as numpy does, and goes back to how it was right after its import: every module,
class, registry and cache of it, by a snapshot (`_Snapshot`). What depends on a project's
settings when it is imported — `django.contrib`, Django REST Framework — is imported again by
each program, from bytecode kept in the runtime's memory.
"""

import collections
import functools
import gc
import gettext
import importlib
import importlib.util
import os
import sys
import threading
import time
import types
import weakref
from importlib.machinery import SourceFileLoader

# What stays loaded, and what each program imports anew.
_CORE = ("django", "asgiref", "sqlparse")
_ANEW = ("django.contrib", "rest_framework")

# The core a site of the course uses: importable without settings, so the snapshot is of a Django
# nobody has configured. A module of the core that is not here is imported anew by each program.
_MODULES = """
django.shortcuts django.urls django.http django.conf.urls.static django.conf.urls.i18n
django.apps.registry django.core.asgi django.core.wsgi django.core.cache.backends.locmem django.core.cache.backends.dummy
django.core.checks django.core.exceptions django.core.files.storage django.core.files.uploadedfile
django.core.handlers.asgi django.core.handlers.wsgi django.core.mail django.core.mail.backends.locmem
django.core.management django.core.management.commands.migrate django.core.management.commands.makemigrations
django.core.management.commands.loaddata django.core.management.commands.check django.core.paginator
django.core.serializers.json django.core.serializers.python django.core.signing django.core.validators
django.db.models django.db.models.functions django.db.migrations.autodetector django.db.migrations.executor
django.db.migrations.writer django.db.migrations.recorder django.db.backends.sqlite3.base django.db.models.sql.compiler
django.dispatch django.forms django.forms.models django.forms.formsets django.middleware.clickjacking
django.middleware.common django.middleware.csrf django.middleware.csp django.middleware.gzip django.middleware.http
django.middleware.locale django.middleware.security django.middleware.cache
django.template.backends.django django.template.context_processors django.template.defaultfilters
django.template.defaulttags django.template.loader django.template.loader_tags django.template.loaders.app_directories
django.template.loaders.cached django.template.loaders.filesystem django.template.loaders.locmem django.template.response
django.templatetags.i18n django.templatetags.l10n django.templatetags.static django.templatetags.tz django.templatetags.cache
django.test django.test.client django.test.utils django.test.runner django.utils.translation.trans_real
django.utils.log django.utils.formats django.utils.timezone django.views.csrf django.views.debug django.views.defaults
django.views.decorators.cache django.views.decorators.csrf django.views.decorators.http django.views.decorators.vary
django.views.generic django.views.static django.conf.locale.ru.formats django.conf.locale.en.formats django.conf.locale.de.formats
""".split()

_PACKAGES = os.path.dirname(importlib.util.find_spec("django").submodule_search_locations[0])


def _of(name, roots):
    return any(name == root or name.startswith(root + ".") for root in roots)


def _core(name):
    return isinstance(name, str) and _of(name, _CORE) and not _of(name, _ANEW)


# Bytecode of Django and of nothing else: a learner's file changes between two runs of one second.
_KEPT = tuple(os.path.join(_PACKAGES, name) + "/" for name in ("django", "asgiref", "sqlparse", "rest_framework"))
_write_bytecode = SourceFileLoader._cache_bytecode


def _cache_bytecode(self, source_path, bytecode_path, data):
    if source_path.startswith(_KEPT):
        _write_bytecode(self, source_path, bytecode_path, data)


class _Bytecode:
    """While it is entered, the modules imported from Django's packages leave their bytecode."""

    def __enter__(self):
        self.saved = sys.dont_write_bytecode
        sys.dont_write_bytecode = False
        SourceFileLoader._cache_bytecode = _cache_bytecode

    def __exit__(self, *_):
        sys.dont_write_bytecode = self.saved
        SourceFileLoader._cache_bytecode = _write_bytecode


_CACHE = type(functools.lru_cache(lambda: None))
# What Python keeps on a class itself.
_CLASS_OWN = {"__dict__", "__weakref__", "__abstractmethods__", "_abc_impl", "__annotations__", "__static_attributes__"}


class _Snapshot:
    """
    What the core's modules, classes, registries and other objects hold: the names in them, and
    the items of their lists, dicts and sets. `restore` puts back what a program added, changed
    or removed, in place, since other modules hold the same objects.
    """

    def __init__(self, modules):
        self.seen = {}
        self.caches = []
        self.locals = []
        todo = [vars(module) for module in modules]
        while todo:
            todo.extend(self._note(todo.pop()))
        self.size = len(self.seen)

    def _note(self, value):
        # By `type`, never `isinstance`: a lazy object of Django answers it by loading the settings.
        kind = type(value)
        if kind in (classmethod, staticmethod):
            value = value.__func__
            kind = type(value)
        if id(value) in self.seen:
            return ()
        if kind is _CACHE:
            self.seen[id(value)] = (value, None)
            self.caches.append(value)
            return ()
        if issubclass(kind, threading.local):
            self.seen[id(value)] = (value, None)
            self.locals.append(value)
            return ()
        if kind in (list, set):
            held = kind(value)
            self.seen[id(value)] = (value, held)
            return list(held)
        if kind in (dict, collections.defaultdict, collections.OrderedDict) or issubclass(kind, dict) and _core(kind.__module__):
            held = dict(value)
            self.seen[id(value)] = (value, held)
            return [item for name, item in held.items() if name != "__builtins__"]
        if issubclass(kind, type):
            if not _core(value.__module__):
                return ()
            held = {name: item for name, item in vars(value).items() if name not in _CLASS_OWN}
            self.seen[id(value)] = (value, held)
            return list(held.values())
        if kind in (weakref.WeakKeyDictionary, weakref.WeakValueDictionary):
            self.seen[id(value)] = (value, dict(value))
            return ()
        if _core(kind.__module__) or kind is types.FunctionType and _core(value.__module__):
            try:
                held = object.__getattribute__(value, "__dict__")
            except AttributeError:
                return ()
            return (held,) if type(held) is dict else ()
        return ()

    def restore(self):
        for value, held in self.seen.values():
            if held is None:
                continue
            if issubclass(type(value), type):
                self._restore_class(value, held)
            elif type(value) is list:
                if len(value) != len(held) or any(a is not b for a, b in zip(value, held)):
                    value[:] = held
            elif type(value) is set:
                if value != held:
                    value.clear()
                    value.update(held)
            elif len(value) != len(held) or any(name not in value or value[name] is not item for name, item in held.items()):
                value.clear()
                value.update(held)
        for cache in self.caches:
            cache.cache_clear()
        for local in self.locals:
            vars(local).clear()

    @staticmethod
    def _restore_class(value, held):
        now = vars(value)
        for name in [name for name in now if name not in held and name not in _CLASS_OWN]:
            type.__delattr__(value, name)
        for name, item in held.items():
            if name not in now or now[name] is not item:
                type.__setattr__(value, name, item)


_snapshot = None
# The core's modules, by name, and the shipped ones whose bytecode is ready.
_loaded = {}
_compiled = set()


def warm(package):
    """
    Loads the core a site needs and compiles what a program imports anew, before the program
    runs: seconds the first time, which are not the program's (`loading` in runner.js).
    """
    global _snapshot
    with _Bytecode():
        if _snapshot is None:
            for name in _MODULES:
                importlib.import_module(name)
            _loaded.update((name, module) for name, module in sys.modules.items() if _core(name))
            _snapshot = _Snapshot(_loaded.values())
        if package == "rest_framework":
            _compile("rest_framework", skip=("templates", "locale", "authtoken"))
        else:
            for name in ("auth", "admin", "contenttypes", "sessions", "messages", "staticfiles"):
                _compile("django/contrib/" + name)


def _compile(folder, skip=("templates", "locale", "static", "management")):
    if folder in _compiled:
        return
    _compiled.add(folder)
    for at, folders, files in os.walk(os.path.join(_PACKAGES, folder)):
        folders[:] = [name for name in folders if name not in skip and name != "__pycache__"]
        for file in files:
            if file.endswith(".py"):
                path = os.path.join(at, file)
                name = os.path.relpath(path, _PACKAGES)[:-3].replace(os.sep, ".")
                SourceFileLoader(name, path).get_code(name)


def reset():
    """Django as right after its import: what a program made of it goes, its database too."""
    if _snapshot is None:
        return
    connections = _loaded["django.db"].connections
    for connection in list(vars(connections._connections._storage).values()) if hasattr(connections._connections, "_storage") else []:
        # Django does not close a database in memory: closing it is what deletes it.
        database = getattr(connection, "connection", None)
        if database is not None:
            database.close()
    for name in [name for name in sys.modules if _of(name, _CORE + _ANEW) and name not in _loaded]:
        del sys.modules[name]
    sys.modules.update(_loaded)
    _snapshot.restore()
    # Translations of a program's own files, and the time zone its settings set for the process.
    gettext._translations.clear()
    if hasattr(time, "tzset"):
        time.tzset()
    gc.collect()
