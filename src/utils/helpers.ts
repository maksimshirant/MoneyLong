export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function parseAmount(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string') {
    const cleaned = value.replace(/\s/g, '').replace(',', '.');
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

type DecimalValue = {
  value: bigint;
  scale: number;
};

function pow10(exp: number): bigint {
  let result = 1n;
  for (let i = 0; i < exp; i += 1) {
    result *= 10n;
  }
  return result;
}

function normalizeDecimal(dec: DecimalValue): DecimalValue {
  let { value, scale } = dec;
  while (scale > 0 && value % 10n === 0n) {
    value /= 10n;
    scale -= 1;
  }
  return { value, scale };
}

function alignScales(a: DecimalValue, b: DecimalValue): [DecimalValue, DecimalValue] {
  if (a.scale === b.scale) return [a, b];
  if (a.scale > b.scale) {
    const factor = pow10(a.scale - b.scale);
    return [a, { value: b.value * factor, scale: a.scale }];
  }
  const factor = pow10(b.scale - a.scale);
  return [{ value: a.value * factor, scale: b.scale }, b];
}

function addDecimal(a: DecimalValue, b: DecimalValue): DecimalValue {
  const [left, right] = alignScales(a, b);
  return normalizeDecimal({ value: left.value + right.value, scale: left.scale });
}

function subDecimal(a: DecimalValue, b: DecimalValue): DecimalValue {
  const [left, right] = alignScales(a, b);
  return normalizeDecimal({ value: left.value - right.value, scale: left.scale });
}

function mulDecimal(a: DecimalValue, b: DecimalValue): DecimalValue {
  return normalizeDecimal({ value: a.value * b.value, scale: a.scale + b.scale });
}

function divDecimal(a: DecimalValue, b: DecimalValue, precision: number): DecimalValue | null {
  if (b.value === 0n) return null;
  const scale = precision + a.scale;
  const numerator = a.value * pow10(precision + b.scale);
  const value = numerator / b.value;
  return normalizeDecimal({ value, scale });
}

function decimalFromString(raw: string): DecimalValue | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const normalized = trimmed.replace(',', '.');
  const sign = normalized.startsWith('-') ? -1n : 1n;
  const unsigned = normalized.startsWith('-') ? normalized.slice(1) : normalized;
  if (!/^\d+(\.\d+)?$/.test(unsigned)) return null;
  const [intPart, fracPart = ''] = unsigned.split('.');
  const scale = fracPart.length;
  const digits = `${intPart}${fracPart}`.replace(/^0+(?=\d)/, '');
  const value = digits ? BigInt(digits) * sign : 0n;
  return normalizeDecimal({ value, scale });
}

function decimalToNumber(dec: DecimalValue, decimals: number): number {
  const scaleDiff = dec.scale - decimals;
  let value = dec.value;
  if (scaleDiff > 0) {
    const factor = pow10(scaleDiff);
    const half = factor / 2n;
    const sign = value < 0n ? -1n : 1n;
    const abs = value < 0n ? -value : value;
    value = (abs + half) / factor * sign;
  } else if (scaleDiff < 0) {
    value = value * pow10(-scaleDiff);
  }
  return Number(value) / Number(pow10(decimals));
}

function tokenizeExpression(input: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let prevType: 'start' | 'number' | 'operator' | 'paren' = 'start';
  const pushCurrent = () => {
    if (current) {
      tokens.push(current);
      current = '';
      prevType = 'number';
    }
  };

  const chars = input.replace(/\s/g, '');
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (/\d/.test(ch) || ch === '.' || ch === ',') {
      current += ch;
      continue;
    }

    if (ch === '-' && (prevType === 'start' || prevType === 'operator' || prevType === 'paren')) {
      const next = chars[i + 1];
      if (next === '(') {
        tokens.push('0');
        tokens.push('-');
        prevType = 'operator';
        continue;
      }
      current = '-';
      continue;
    }

    pushCurrent();
    if ('+-*/()'.includes(ch)) {
      tokens.push(ch);
      prevType = ch === '(' ? 'paren' : 'operator';
    }
  }
  pushCurrent();
  return tokens;
}

function toPostfix(tokens: string[]): string[] | null {
  const output: string[] = [];
  const ops: string[] = [];
  const precedence: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2 };

  for (const token of tokens) {
    if (/^-?\d+([.,]\d+)?$/.test(token)) {
      output.push(token);
      continue;
    }

    if (token in precedence) {
      while (ops.length > 0) {
        const top = ops[ops.length - 1];
        if (top in precedence && precedence[top] >= precedence[token]) {
          output.push(ops.pop() as string);
        } else {
          break;
        }
      }
      ops.push(token);
      continue;
    }

    if (token === '(') {
      ops.push(token);
      continue;
    }

    if (token === ')') {
      while (ops.length > 0 && ops[ops.length - 1] !== '(') {
        output.push(ops.pop() as string);
      }
      if (ops.pop() !== '(') return null;
    }
  }

  while (ops.length > 0) {
    const op = ops.pop() as string;
    if (op === '(') return null;
    output.push(op);
  }

  return output;
}

export function evaluateExpression(input: string, precision = 6): number | null {
  const tokens = tokenizeExpression(input);
  if (tokens.length === 0) return null;
  const postfix = toPostfix(tokens);
  if (!postfix) return null;

  const stack: DecimalValue[] = [];
  for (const token of postfix) {
    if (/^-?\d+([.,]\d+)?$/.test(token)) {
      const dec = decimalFromString(token);
      if (!dec) return null;
      stack.push(dec);
      continue;
    }

    const right = stack.pop();
    const left = stack.pop();
    if (!left || !right) return null;

    let result: DecimalValue | null = null;
    if (token === '+') result = addDecimal(left, right);
    if (token === '-') result = subDecimal(left, right);
    if (token === '*') result = mulDecimal(left, right);
    if (token === '/') result = divDecimal(left, right, precision);
    if (!result) return null;
    stack.push(result);
  }

  if (stack.length !== 1) return null;
  return decimalToNumber(stack[0], 2);
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}
