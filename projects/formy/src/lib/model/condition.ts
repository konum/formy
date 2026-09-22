/*
 * Evaluador de condiciones de visibilidad.
 *
 * Gramática:
 *   Expr       ::= OrExpr
 *   OrExpr     ::= AndExpr ( ("OR" | "||") AndExpr )*
 *   AndExpr    ::= Unary   ( ("AND" | "&&") Unary )*
 *   Unary      ::= ("NOT" | "!") Unary | "(" Expr ")" | Comparison
 *   Comparison ::= Key [ Op Value ]
 *   Op         ::= "<=" | ">=" | "!=" | "<>" | "==" | "=" | "<" | ">"
 *   Value      ::= '...' | "..." | valor sin comillas
 *
 * Ejemplos: input1=true / edad>=18 / ciudad=San Pedro
 *           (input1=true OR edad>=18) AND NOT ciudad='SAN ANDRES'
 */

export type ConditionValues = { [key: string]: any };

export interface ConditionAnalysis {
  valid: boolean;
  error?: string;
  keys: string[];
}

type Node =
  | { t: 'or' | 'and', l: Node, r: Node }
  | { t: 'not', n: Node }
  | { t: 'key', key: string }
  | { t: 'cmp', key: string, op: string, val: string, quoted: boolean };

const OPS = ['<=', '>=', '!=', '<>', '==', '=', '<', '>'];
const KEY_STOP = /[\s()<>=!&|'"]/;
const NUM = /^-?\d+(\.\d+)?$/;
const RESERVED = ['AND', 'OR', 'NOT'];

class P {
  i = 0;
  constructor(public s: string) { }

  ws() {
    while (this.i < this.s.length && /\s/.test(this.s[this.i])) { this.i++; }
  }

  /* ¿está la palabra `w` en la posición `j` y termina en un límite de clave?
     Así `DOLORES` no se lee como el operador OR. */
  atWord(w: string, j: number): boolean {
    if (this.s.substr(j, w.length).toUpperCase() !== w) { return false; }
    const after = this.s[j + w.length];
    return after === undefined || KEY_STOP.test(after);
  }

  kw(w: string): boolean {
    this.ws();
    const isWord = /[A-Z]/.test(w[0]);
    if (isWord ? !this.atWord(w, this.i) : this.s.substr(this.i, w.length) !== w) {
      return false;
    }
    this.i += w.length;
    return true;
  }

  key(): string {
    this.ws();
    const start = this.i;
    while (this.i < this.s.length && !KEY_STOP.test(this.s[this.i])) { this.i++; }
    const k = this.s.slice(start, this.i);
    if (!k) { throw new Error('Se esperaba una clave'); }
    if (RESERVED.indexOf(k.toUpperCase()) >= 0) { throw new Error(`Se esperaba una clave, no "${k}"`); }
    return k;
  }

  op(): string {
    this.ws();
    for (const o of OPS) {
      if (this.s.substr(this.i, o.length) === o) {
        this.i += o.length;
        return o;
      }
    }
    return '';
  }

  /* Modo valor: come con avidez hasta un operador lógico o un ")" que cierre
     un paréntesis abierto, para que "ciudad=San Pedro" siga funcionando. */
  value(depth: number): { val: string, quoted: boolean } {
    this.ws();
    const q = this.s[this.i];
    if (q === '"' || q === '\'') {
      const end = this.s.indexOf(q, this.i + 1);
      if (end < 0) { throw new Error('Falta cerrar la comilla'); }
      const val = this.s.slice(this.i + 1, end);
      this.i = end + 1;
      return { val: val, quoted: true };
    }
    const start = this.i;
    while (this.i < this.s.length) {
      const c = this.s[this.i];
      if (depth > 0 && c === ')') { break; }
      if ((c === '&' && this.s[this.i + 1] === '&') || (c === '|' && this.s[this.i + 1] === '|')) { break; }
      if (/\s/.test(c)) {
        let j = this.i;
        while (j < this.s.length && /\s/.test(this.s[j])) { j++; }
        if (this.atWord('AND', j) || this.atWord('OR', j)) { break; }
      }
      this.i++;
    }
    const val = this.s.slice(start, this.i).trim();
    return { val: val, quoted: false };
  }
}

function pOr(p: P, d: number): Node {
  let n = pAnd(p, d);
  while (p.kw('OR') || p.kw('||')) { n = { t: 'or', l: n, r: pAnd(p, d) }; }
  return n;
}

function pAnd(p: P, d: number): Node {
  let n = pUnary(p, d);
  while (p.kw('AND') || p.kw('&&')) { n = { t: 'and', l: n, r: pUnary(p, d) }; }
  return n;
}

function pUnary(p: P, d: number): Node {
  p.ws();
  if (p.kw('NOT') || (p.s[p.i] === '!' && p.s[p.i + 1] !== '=' && p.kw('!'))) {
    return { t: 'not', n: pUnary(p, d) };
  }
  if (p.kw('(')) {
    const n = pOr(p, d + 1);
    if (!p.kw(')')) { throw new Error('Falta cerrar el paréntesis'); }
    return n;
  }
  const key = p.key();
  const op = p.op();
  if (!op) { return { t: 'key', key: key }; }
  const v = p.value(d);
  return {
    t: 'cmp',
    key: key,
    op: op === '=' ? '==' : op === '<>' ? '!=' : op,
    val: v.val,
    quoted: v.quoted
  };
}

/* El AST se cachea por string: valueChanges dispara en cada tecla, y el editor
   genera una condición nueva por pulsación. Guarda un string si no compila. */
const cache: { [condition: string]: Node | string } = {};
let cacheSize = 0;

function compile(condition: string): Node | string {
  if (cache[condition] === undefined) {
    let result: Node | string;
    try {
      const p = new P(condition);
      result = pOr(p, 0);
      p.ws();
      if (p.i < p.s.length) { throw new Error(`Sobra "${p.s.slice(p.i)}"`); }
    } catch (e) {
      result = (e && e.message) || 'Condición inválida';
      console.warn(`formy: condición inválida "${condition}": ${result}`);
    }
    if (cacheSize > 200) {
      for (const k in cache) { delete cache[k]; }
      cacheSize = 0;
    }
    cache[condition] = result;
    cacheSize++;
  }
  return cache[condition];
}

/* Centinela para "clave desconocida", que sube hasta evaluateCondition. */
const UNKNOWN = {};

function read(values: ConditionValues, key: string): any {
  if (!(key in values)) { throw UNKNOWN; }
  return values[key];
}

function rel(a: any, op: string, b: any): boolean {
  return op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b;
}

function compare(left: any, op: string, right: string, quoted: boolean): boolean {
  if (Array.isArray(left)) {
    if (op === '==' || op === '!=') {
      const hit = right === ''
        ? left.length === 0
        : left.some(x => `${x}` === right);
      return op === '==' ? hit : !hit;
    }
    return NUM.test(right) ? rel(left.length, op, +right) : false;
  }
  const ls = left === null || left === undefined ? '' : `${left}`;
  const numeric = !quoted && NUM.test(ls) && NUM.test(right);
  if (op === '==' || op === '!=') {
    const eq = numeric ? +ls === +right
      : typeof left === 'boolean' ? ls === right.toLowerCase()
        : ls === right;
    return op === '==' ? eq : !eq;
  }
  return numeric ? rel(+ls, op, +right) : rel(ls, op, right);
}

function truthy(v: any): boolean {
  return Array.isArray(v) ? v.length > 0 : !!v && v !== 'false' && v !== '0';
}

function run(n: Node, values: ConditionValues): boolean {
  switch (n.t) {
    case 'or': return run(n.l, values) || run(n.r, values);
    case 'and': return run(n.l, values) && run(n.r, values);
    case 'not': return !run(n.n, values);
    case 'key': return truthy(read(values, n.key));
    default: return compare(read(values, n.key), n.op, n.val, n.quoted);
  }
}

/**
 * Evalúa una condición. Nunca lanza: si la expresión está mal formada o
 * referencia una clave que no existe devuelve `fallback` (true = mostrar).
 */
export function evaluateCondition(condition: string, values: ConditionValues, fallback = true): boolean {
  if (!condition || !condition.trim()) { return true; }
  const compiled = compile(condition);
  if (typeof compiled === 'string') { return fallback; }
  try {
    return run(compiled, values || {});
  } catch (e) {
    return fallback;
  }
}

/**
 * Chequea la sintaxis de una condición y devuelve las claves que referencia.
 * Pensado para la validación del editor.
 */
export function analyzeCondition(condition: string): ConditionAnalysis {
  if (!condition || !condition.trim()) { return { valid: true, keys: [] }; }
  const compiled = compile(condition);
  if (typeof compiled === 'string') { return { valid: false, error: compiled, keys: [] }; }
  const keys: string[] = [];
  const walk = (n: Node) => {
    switch (n.t) {
      case 'or':
      case 'and':
        walk(n.l);
        walk(n.r);
        break;
      case 'not':
        walk(n.n);
        break;
      default:
        if (keys.indexOf(n.key) < 0) {
          keys.push(n.key);
        }
    }
  };
  walk(compiled);
  return { valid: true, keys: keys };
}
