// Safe recursive-descent mathematical expression evaluator & Linear Algebra suite

type Token =
  | { type: 'num'; value: number }
  | { type: 'id'; value: string }
  | { type: 'op'; value: string }
  | { type: 'paren'; value: '(' | ')' }
  | { type: 'comma' };

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = expr.trim();
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9.eE]/.test(s[i])) {
        if ((s[i] === 'e' || s[i] === 'E') && i + 1 < s.length && (s[i + 1] === '+' || s[i + 1] === '-')) {
          numStr += s[i] + s[i + 1];
          i += 2;
          continue;
        }
        if ((s[i] === 'e' || s[i] === 'E') && (i + 1 >= s.length || !/[0-9+\-]/.test(s[i + 1]))) {
          break;
        }
        numStr += s[i++];
      }
      const val = Number(numStr);
      if (Number.isNaN(val)) throw new Error(`Invalid number: ${numStr}`);
      tokens.push({ type: 'num', value: val });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) {
        id += s[i++];
      }
      tokens.push({ type: 'id', value: id });
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    throw new Error(`Unexpected character: ${ch}`);
  }
  return tokens;
}

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  atan2: Math.atan2,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  exp: Math.exp,
  ln: Math.log,
  log: Math.log10,
  log2: Math.log2,
  sqrt: Math.sqrt,
  abs: Math.abs,
  floor: Math.floor,
  ceil: Math.ceil,
  min: Math.min,
  max: Math.max,
  pow: Math.pow,
};

export function evaluateMathExpr(expr: string, vars: Record<string, number> = {}): number {
  const tokens = tokenize(expr);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/[+-]/)) {
      const op = (consume() as { type: 'op'; value: string }).value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (
      peek()?.type === 'op' &&
      ((peek() as { type: 'op'; value: string }).value === '*' ||
        (peek() as { type: 'op'; value: string }).value === '/')
    ) {
      const op = (consume() as { type: 'op'; value: string }).value;
      const right = parsePower();
      left = op === '*' ? left * right : left / right;
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '^') {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek()?.type === 'op') {
      const op = (peek() as { type: 'op'; value: string }).value;
      if (op === '+' || op === '-') {
        consume();
        const val = parseUnary();
        return op === '-' ? -val : val;
      }
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of expression');
    if (tok.type === 'num') {
      consume();
      // Implicit multiplication like 2x or 2(x)
      const next = peek();
      if (next && (next.type === 'id' || (next.type === 'paren' && next.value === '('))) {
        return tok.value * parsePower();
      }
      return tok.value;
    }
    if (tok.type === 'id') {
      consume();
      const name = tok.value;
      if (peek()?.type === 'paren' && (peek() as { type: 'paren'; value: string }).value === '(') {
        consume();
        const args: number[] = [];
        if (!(peek()?.type === 'paren' && (peek() as { type: 'paren'; value: string }).value === ')')) {
          args.push(parseExpression());
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseExpression());
          }
        }
        const close = consume();
        if (!close || close.type !== 'paren' || close.value !== ')') {
          throw new Error(`Expected ')' after function ${name}`);
        }
        const fn = FUNCTIONS[name.toLowerCase()];
        if (!fn) throw new Error(`Unknown function: ${name}`);
        return fn(...args);
      }
      if (name in vars) return vars[name];
      if (name.toLowerCase() === 'pi') return Math.PI;
      if (name.toLowerCase() === 'e') return Math.E;
      throw new Error(`Unknown variable: ${name}`);
    }
    if (tok.type === 'paren' && tok.value === '(') {
      consume();
      const val = parseExpression();
      const close = consume();
      if (!close || close.type !== 'paren' || close.value !== ')') {
        throw new Error("Expected ')'");
      }
      return val;
    }
    throw new Error('Invalid syntax');
  }

  const res = parseExpression();
  if (pos < tokens.length) throw new Error('Unexpected trailing tokens');
  return res;
}

// Complex Number Helpers
export interface Complex {
  re: number;
  im: number;
}

export const C = {
  add: (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im }),
  sub: (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im }),
  mul: (a: Complex, b: Complex): Complex => ({
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  }),
  div: (a: Complex, b: Complex): Complex => {
    const denom = b.re * b.re + b.im * b.im || 1e-18;
    return {
      re: (a.re * b.re + a.im * b.im) / denom,
      im: (a.im * b.re - a.re * b.im) / denom,
    };
  },
  abs2: (a: Complex): number => a.re * a.re + a.im * a.im,
  abs: (a: Complex): number => Math.hypot(a.re, a.im),
  phase: (a: Complex): number => Math.atan2(a.im, a.re),
};

// Matrix Linear Algebra Suite
export function matrixDeterminant(mat: number[][]): number {
  const n = mat.length;
  if (n === 1) return mat[0][0];
  if (n === 2) return mat[0][0] * mat[1][1] - mat[0][1] * mat[1][0];
  const m = mat.map((row) => [...row]);
  let det = 1;
  for (let i = 0; i < n; i++) {
    let pivot = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(m[r][i]) > Math.abs(m[pivot][i])) pivot = r;
    }
    if (Math.abs(m[pivot][i]) < 1e-12) return 0;
    if (pivot !== i) {
      [m[i], m[pivot]] = [m[pivot], m[i]];
      det = -det;
    }
    det *= m[i][i];
    for (let r = i + 1; r < n; r++) {
      const factor = m[r][i] / m[i][i];
      for (let c = i; c < n; c++) {
        m[r][c] -= factor * m[i][c];
      }
    }
  }
  return det;
}

export function matrixRREF(mat: number[][]): number[][] {
  const rows = mat.length;
  const cols = mat[0].length;
  const m = mat.map((r) => [...r]);
  let lead = 0;
  for (let r = 0; r < rows; r++) {
    if (lead >= cols) break;
    let i = r;
    while (Math.abs(m[i][lead]) < 1e-10) {
      i++;
      if (i === rows) {
        i = r;
        lead++;
        if (lead === cols) return m;
      }
    }
    [m[i], m[r]] = [m[r], m[i]];
    const lv = m[r][lead];
    for (let j = 0; j < cols; j++) m[r][j] /= lv;
    for (let k = 0; k < rows; k++) {
      if (k !== r) {
        const factor = m[k][lead];
        for (let j = 0; j < cols; j++) m[k][j] -= factor * m[r][j];
      }
    }
    lead++;
  }
  return m.map((row) => row.map((v) => (Math.abs(v) < 1e-10 ? 0 : v)));
}

export function matrixInverse(mat: number[][]): number[][] | null {
  const n = mat.length;
  const aug = mat.map((row, i) => [
    ...row,
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);
  const rref = matrixRREF(aug);
  for (let i = 0; i < n; i++) {
    if (Math.abs(rref[i][i] - 1) > 1e-7) return null;
  }
  return rref.map((row) => row.slice(n));
}

export function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const inv = matrixInverse(A);
  if (!inv) return null;
  return inv.map((row) => row.reduce((sum, val, idx) => sum + val * b[idx], 0));
}

export interface EigenResult {
  realValues: string[];
  vectors: string[];
  isSymmetric: boolean;
}

export function computeEigen2x2(A: number[][]): EigenResult {
  const a = A[0][0], b = A[0][1], c = A[1][0], d = A[1][1];
  const trace = a + d;
  const det = a * d - b * c;
  const disc = trace * trace - 4 * det;
  const isSymmetric = Math.abs(b - c) < 1e-9;

  if (disc >= -1e-10) {
    const sq = Math.sqrt(Math.max(0, disc));
    const l1 = (trace + sq) / 2;
    const l2 = (trace - sq) / 2;
    const getVec = (lam: number) => {
      if (Math.abs(b) > 1e-9) {
        const len = Math.hypot(b, lam - a);
        return `[${(b / len).toFixed(3)}, ${((lam - a) / len).toFixed(3)}]ᵀ`;
      }
      if (Math.abs(c) > 1e-9) {
        const len = Math.hypot(lam - d, c);
        return `[${((lam - d) / len).toFixed(3)}, ${(c / len).toFixed(3)}]ᵀ`;
      }
      return Math.abs(a - lam) < 1e-9 ? '[1.000, 0.000]ᵀ' : '[0.000, 1.000]ᵀ';
    };
    return {
      realValues: [l1.toFixed(4), l2.toFixed(4)],
      vectors: [getVec(l1), getVec(l2)],
      isSymmetric,
    };
  } else {
    const re = (trace / 2).toFixed(4);
    const im = (Math.sqrt(-disc) / 2).toFixed(4);
    return {
      realValues: [`${re} + ${im}i`, `${re} - ${im}i`],
      vectors: ['Complex conjugate pair', 'Complex conjugate pair'],
      isSymmetric,
    };
  }
}

export function jacobiEigenSymmetric(A: number[][]): { values: number[]; vectors: number[][] } {
  const n = A.length;
  const M = A.map((r) => [...r]);
  const V: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  );
  for (let iter = 0; iter < 60; iter++) {
    let p = 0, q = 1, maxOff = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (Math.abs(M[i][j]) > maxOff) {
          maxOff = Math.abs(M[i][j]);
          p = i;
          q = j;
        }
      }
    }
    if (maxOff < 1e-10) break;
    const app = M[p][p], aqq = M[q][q], apq = M[p][q];
    const phi = 0.5 * Math.atan2(2 * apq, aqq - app);
    const c = Math.cos(phi), s = Math.sin(phi);
    for (let i = 0; i < n; i++) {
      if (i !== p && i !== q) {
        const mip = M[i][p], miq = M[i][q];
        M[i][p] = M[p][i] = c * mip - s * miq;
        M[i][q] = M[q][i] = s * mip + c * miq;
      }
      const vip = V[i][p], viq = V[i][q];
      V[i][p] = c * vip - s * viq;
      V[i][q] = s * vip + c * viq;
    }
    M[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
    M[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
    M[p][q] = M[q][p] = 0;
  }
  return {
    values: Array.from({ length: n }, (_, i) => M[i][i]),
    vectors: Array.from({ length: n }, (_, col) => Array.from({ length: n }, (_, row) => V[row][col])),
  };
}
