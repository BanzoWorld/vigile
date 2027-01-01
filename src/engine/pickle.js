// Lit un fichier « pickle » (modèles PyTorch, joblib, .pkl…) instruction par instruction, sans le charger.
// Un pickle est un mini-programme : le simple fait de l'ouvrir en Python peut lancer n'importe quelle commande.
import { latin1, toText, u32 } from './bytes.js';

const DANGER =
  /^(?:os|posix|nt|subprocess|sys|commands|popen2|pty|socket|ssl|shutil|runpy|webbrowser|ctypes(?:\..*)?|_ctypes|importlib(?:\..*)?|imp|code|codeop|bdb|pdb|cProfile|profile|trace|timeit|asyncio(?:\..*)?|multiprocessing(?:\..*)?|threading|signal|pickle|_pickle|marshal|types|functools|operator|requests(?:\..*)?|urllib(?:\..*)?|http(?:\..*)?|httplib|aiohttp(?:\..*)?|ftplib|smtplib|telnetlib|xmlrpc(?:\..*)?|pip(?:\..*)?|ensurepip|venv|pkgutil|zipimport|linecache|inspect|gc|platform|tempfile|io|_io|pathlib|glob|fileinput|builtins|__builtin__|idlelib(?:\..*)?|lib2to3(?:\..*)?|distutils(?:\..*)?|doctest|unittest(?:\..*)?|test(?:\..*)?|torch\.hub|torch\.utils\.(?:bottleneck|collect_env|model_zoo|cpp_extension).*|torch\._inductor.*|torch\.jit\.unsupported.*|torch\.serialization|torch\.testing.*|torch\.distributed\..*|numpy\.testing.*|numpy\.f2py.*|numpy\.distutils.*)$/;
// Modules livrés avec Python : aucun n'a sa place dans un modèle, hormis ceux jugés plus bas.
const STDLIB = new Set(
  '_abc _aix_support _android_support _apple_support _ast _asyncio _bisect _blake2 _bz2 _codecs_cn _codecs_hk _codecs_iso2022 _codecs_jp _codecs_kr _codecs_tw _collections_abc _colorize _compat_pickle _compression _contextvars _csv _ctypes _curses _curses_panel _datetime _dbm _decimal _elementtree _frozen_importlib _frozen_importlib_external _functools _gdbm _hashlib _heapq _imp _interpchannels _interpqueues _interpreters _ios_support _json _locale _lsprof _lzma _markupbase _md5 _multibytecodec _multiprocessing _opcode _opcode_metadata _operator _osx_support _overlapped _pickle _posixshmem _posixsubprocess _py_abc _pydatetime _pydecimal _pyio _pylong _pyrepl _queue _random _scproxy _sha1 _sha2 _sha3 _signal _sitebuiltins _socket _sqlite3 _sre _ssl _stat _statistics _string _strptime _suggestions _symtable _sysconfig _thread _threading_local _tkinter _tokenize _tracemalloc _typing _uuid _warnings _weakref _weakrefset _winapi _wmi _zoneinfo antigravity ast asyncio atexit base64 bdb binascii bisect bz2 cProfile cmath cmd code codecs codeop colorsys compileall concurrent configparser contextlib contextvars csv ctypes curses dbm difflib dis doctest email encodings ensurepip errno faulthandler fcntl filecmp fileinput fnmatch ftplib gc genericpath getopt getpass gettext glob graphlib grp gzip hashlib heapq hmac html http idlelib imaplib importlib inspect itertools json keyword linecache locale logging lzma mailbox marshal mimetypes mmap modulefinder msvcrt multiprocessing netrc nt ntpath nturl2path opcode optparse os pdb pickle pickletools pkgutil platform plistlib poplib posix posixpath pprint profile pstats pty pwd py_compile pyclbr pydoc pydoc_data pyexpat queue quopri readline reprlib resource rlcompleter runpy sched secrets select selectors shelve shlex shutil signal site smtplib socket socketserver sqlite3 sre_compile sre_constants sre_parse ssl stat stringprep subprocess symtable sys sysconfig syslog tabnanny tarfile tempfile termios textwrap this threading timeit tkinter token tokenize tomllib trace traceback tracemalloc tty turtle turtledemo unicodedata unittest urllib venv warnings wave webbrowser winreg winsound wsgiref xml xmlrpc zipapp zipfile zipimport zlib posix nt _winapi _posixsubprocess commands popen2 imp distutils asyncore asynchat smtpd'.split(
    ' ',
  ),
);
const HARMLESS_BUILTIN =
  /^(?:set|frozenset|dict|list|tuple|int|float|str|bytes|bytearray|bool|complex|slice|range|object|type|print|len|NoneType|Ellipsis)$/;
const OKAY = new Set([
  'functools partial',
  'operator itemgetter',
  'operator attrgetter',
  'types SimpleNamespace',
  'types CodeType_',
  'pathlib Path',
  'pathlib PosixPath',
  'pathlib PurePosixPath',
  'pathlib WindowsPath',
  'torch.serialization _get_layout',
  'io BytesIO',
  '_io BytesIO',
]);
const EVIL_BUILTIN =
  /^(?:eval|exec|execfile|compile|open|getattr|setattr|__import__|apply|input|globals|vars|breakpoint|map|filter)$/;
const KNOWN =
  /^(?:torch|numpy|collections|_codecs|copy_?reg|copyreg|datetime|decimal|fractions|uuid|sklearn|scipy|pandas|xgboost|lightgbm|catboost|transformers|tokenizers|diffusers|ultralytics|models|utils|fairseq|argparse|enum|re|random|joblib|pytorch_lightning|lightning|lightning_fabric|omegaconf|typing|__main__|omegaconf|easydict|yolov5|timm|peft|accelerate|trl|stable_baselines3|gym|gymnasium|spacy|thinc|nltk|gensim|keras|tensorflow|detectron2|mmcv|mmengine|mmdet|whisper|speechbrain|TTS|nemo|cv2|PIL|networkx|dill|cloudpickle)(?:\.|$)/;

export function judgeGlobal(mod, name) {
  const top = name.split('.')[0];
  if (mod === 'builtins' || mod === '__builtin__')
    return EVIL_BUILTIN.test(top) ? 'danger' : HARMLESS_BUILTIN.test(top) ? 'ok' : 'louche';
  if (OKAY.has(mod + ' ' + name)) return 'ok';
  if (mod.startsWith('torch.distributed') && !/rpc|launch|run|elastic/.test(mod)) return 'ok';
  if (DANGER.test(mod) || STDLIB.has(mod.split('.')[0])) return 'danger';
  if (
    /(?:^|\.)(?:system|popen|exec|eval|Popen|CreateProcess\w*|fork_exec|spawn\w*|execv\w*|check_output|getoutput|run_path|run_module|load_module|loadtxt_exec)$/.test(
      name,
    )
  )
    return 'danger';
  return KNOWN.test(mod) ? 'ok' : 'inconnu';
}

const LEN1 = {
  K: 1,
  M: 2,
  J: 4,
  G: 8,
  h: 1,
  q: 1,
  j: 4,
  r: 4,
  '\x80': 1,
  '\x82': 1,
  '\x83': 2,
  '\x84': 4,
  '\x95': 8,
};
const LINE = new Set(['F', 'I', 'L', 'S', 'V', 'P', 'g', 'p']);

/** @returns {{globals:{mod:string,name:string,at:number,called:boolean}[], strings:string[], ok:boolean, error?:string, end:number}} */
export function readPickle(b, start = 0) {
  const globals = [],
    strings = [];
  const memo = new Map();
  const stack = [];
  let p = start,
    error,
    frames = 0,
    ops = 0;
  const line = () => {
    const e = b.indexOf(10, p);
    if (e < 0 || e - p > 1e6) throw new Error('ligne sans fin');
    const s = latin1(b, p, e);
    p = e + 1;
    return s;
  };
  const str = (n) => {
    if (p + n > b.length) throw new Error('fichier coupé');
    const s = n > 4e5 ? '' : toText(b.subarray(p, p + n));
    p += n;
    return s;
  };
  const add = (mod, name, at) => {
    const g = { mod: String(mod), name: String(name), at, called: false };
    globals.push(g);
    stack.push(g);
  };
  const pushS = (s) => {
    stack.push(s);
    if (s.length > 5 && strings.length < 400) strings.push(s.slice(0, 2000));
  };
  const toMark = () => {
    const a = [];
    while (stack.length) {
      const x = stack.pop();
      if (x === toMark) break;
      a.unshift(x);
    }
    return a;
  };
  try {
    for (;;) {
      if (p >= b.length) throw new Error('fin inattendue');
      if (++ops > 4e6) throw new Error('trop long');
      const at = p;
      const c = String.fromCharCode(b[p++]);
      if (c === '.') return { globals, strings, ok: true, end: p };
      switch (c) {
        case 'c': {
          const m = line(),
            n = line();
          add(m, n, at);
          break;
        }
        case 'i': {
          const m = line(),
            n = line();
          toMark();
          add(m, n, at);
          globals[globals.length - 1].called = true;
          break;
        }
        case '\x93': {
          const n = stack.pop(),
            m = stack.pop();
          add(typeof m === 'string' ? m : '?', typeof n === 'string' ? n : '?', at);
          break;
        }
        case 'R':
        case '\x81': {
          stack.pop();
          const f = stack.pop();
          if (f && typeof f === 'object' && 'mod' in f) {
            f.called = true;
            stack.push({ of: f });
          } else stack.push(null);
          break;
        }
        case '\x92': {
          stack.pop();
          stack.pop();
          const f = stack.pop();
          if (f?.mod) f.called = true;
          stack.push(null);
          break;
        }
        case 'o': {
          const a = toMark();
          if (a[0]?.mod) a[0].called = true;
          stack.push(null);
          break;
        }
        case 'b':
          stack.pop();
          break;
        case '(':
          stack.push(toMark);
          break;
        case '0':
          stack.pop();
          break;
        case '1':
          toMark();
          break;
        case '2':
          stack.push(stack[stack.length - 1]);
          break;
        case 't':
        case 'l':
        case 'd':
        case '\x90':
        case '\x91':
          toMark();
          if (c !== '\x90') stack.push(null);
          break;
        case 'a':
          stack.pop();
          break;
        case 's':
          stack.pop();
          stack.pop();
          break;
        case 'e':
        case 'u':
          toMark();
          break;
        case '\x85':
          stack.pop();
          stack.push(null);
          break;
        case '\x86':
          stack.pop();
          stack.pop();
          stack.push(null);
          break;
        case '\x87':
          stack.pop();
          stack.pop();
          stack.pop();
          stack.push(null);
          break;
        case 'N':
        case '\x88':
        case '\x89':
        case ')':
        case ']':
        case '}':
        case '\x8f':
        case '\x97':
          stack.push(null);
          break;
        case '\x98':
          break;
        case 'Q':
          stack.pop();
          stack.push(null);
          break;
        case '\x94':
          memo.set(memo.size, stack[stack.length - 1]);
          break;
        case 'X':
        case 'T':
        case 'B': {
          const n = u32(b, p);
          p += 4;
          pushS(str(n));
          break;
        }
        case '\x8c':
        case 'U':
        case 'C': {
          const n = b[p++];
          pushS(str(n));
          break;
        }
        case '\x8d':
        case '\x8e':
        case '\x96': {
          const n = u32(b, p) + u32(b, p + 4) * 4294967296;
          p += 8;
          pushS(str(n));
          break;
        }
        case '\x8a': {
          const n = b[p++];
          p += n;
          stack.push(null);
          break;
        }
        case '\x8b': {
          const n = u32(b, p);
          p += 4 + n;
          stack.push(null);
          break;
        }
        case '\x95':
          p += 8;
          frames++;
          break;
        default:
          if (LINE.has(c)) {
            const s = line();
            if (c === 'p') memo.set(Number(s), stack[stack.length - 1]);
            else if (c === 'g') stack.push(memo.get(Number(s)) ?? null);
            else if (c === 'S') pushS(s.replace(/^['"]|['"]$/g, ''));
            else if (c === 'V') pushS(s);
            else stack.push(null);
          } else if (c in LEN1) {
            const n = LEN1[c];
            const v = n === 1 ? b[p] : n === 4 ? u32(b, p) : 0;
            p += n;
            if (c === 'h' || c === 'j') stack.push(memo.get(v) ?? null);
            else if (c === 'q' || c === 'r') memo.set(v, stack[stack.length - 1]);
            else if (c !== '\x80') stack.push(null);
          } else throw new Error('instruction inconnue 0x' + c.charCodeAt(0).toString(16));
      }
    }
  } catch (e) {
    error = e.message;
  }
  return { globals, strings, ok: false, error, end: p };
}

export const looksPickle = (b) =>
  (b[0] === 0x80 && b[1] >= 2 && b[1] <= 5) ||
  /^(?:c[\w.]+\n\w+\n|\(?[ldt]?p?\d*\n?\(?c[\w.]+\n\w+\n|\(i[\w.]+\n)/.test(latin1(b, 0, 200));

/** Un fichier peut contenir plusieurs pickles à la suite (ancien format PyTorch). */
export function scanPickles(b) {
  const all = { globals: [], strings: [], ok: true, error: undefined };
  let p = 0;
  for (let i = 0; i < 12 && p < b.length; i++) {
    const r = readPickle(b, p);
    all.globals.push(...r.globals);
    all.strings.push(...r.strings);
    if (!r.ok) {
      if (i === 0 || r.globals.length) {
        all.ok = false;
        all.error = r.error;
      }
      break;
    }
    p = r.end;
    if (b[p] !== 0x80) break;
  }
  return all;
}
