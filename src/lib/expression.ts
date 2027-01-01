/**
 * Evaluator for the formulas of domain profiles (e.g. the computed values of a block).
 *
 * Formulas come from profiles that may be shared by others, so they are parsed and
 * evaluated here instead of being run as JavaScript. Supported:
 *
 * - numbers, variables, parentheses
 * - `+ - * / %`, `^` (power), unary `-`
 * - comparisons `< <= > >= == !=` and `and`, `or`, `not` (true = 1, false = 0)
 * - `cond ? a : b`
 * - functions: min, max, abs, ceil, floor, round, sqrt, log (natural), log2, log10, exp
 * - `sum(k, from, to, expression)`: sum of the expression for k = from … to
 */

type Node =
  | { kind: "number"; value: number }
  | { kind: "variable"; name: string }
  | { kind: "unary"; op: string; arg: Node }
  | { kind: "binary"; op: string; left: Node; right: Node }
  | { kind: "conditional"; test: Node; whenTrue: Node; whenFalse: Node }
  | { kind: "call"; name: string; args: Node[] };

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  min: Math.min,
  max: Math.max,
  abs: Math.abs,
  ceil: Math.ceil,
  floor: Math.floor,
  round: Math.round,
  sqrt: Math.sqrt,
  log: Math.log,
  log2: Math.log2,
  log10: Math.log10,
  exp: Math.exp,
};

/** Upper bound of the iterations of sum(), so a formula cannot hang the modeler. */
const MAX_SUM_TERMS = 100000;

export class ExpressionError extends Error {}

function tokenize(source: string): string[] {
  const tokens: string[] = [];
  const pattern =
    /\s*(\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?|[A-Za-z_][A-Za-z_0-9]*|<=|>=|==|!=|&&|\|\||[-+*/%^(),<>?:!])/y;
  let index = 0;
  while (index < source.length) {
    if (/^\s*$/.test(source.slice(index))) break;
    pattern.lastIndex = index;
    const match = pattern.exec(source);
    if (!match) {
      throw new ExpressionError(
        `Unexpected character "${source.slice(index).trim()[0]}"`,
      );
    }
    tokens.push(match[1]);
    index = pattern.lastIndex;
  }
  return tokens;
}

/** Parses a formula; throws an ExpressionError if it is invalid. */
export function parseExpression(source: string): Node {
  const tokens = tokenize(source);
  let position = 0;
  const peek = () => tokens[position];
  const next = () => tokens[position++];
  const expect = (token: string) => {
    if (next() !== token) throw new ExpressionError(`Expected "${token}"`);
  };

  const binary = (
    operand: () => Node,
    operators: Record<string, string>,
  ): (() => Node) => {
    return () => {
      let left = operand();
      while (peek() !== undefined && Object.hasOwn(operators, peek())) {
        const op = operators[next()];
        left = { kind: "binary", op, left, right: operand() };
      }
      return left;
    };
  };

  const primary = (): Node => {
    const token = next();
    if (token === undefined) throw new ExpressionError("Unexpected end");
    if (token === "(") {
      const inner = conditional();
      expect(")");
      return inner;
    }
    if (/^[\d.]/.test(token)) return { kind: "number", value: Number(token) };
    if (/^[A-Za-z_]/.test(token)) {
      if (peek() === "(") {
        next();
        const args: Node[] = [];
        if (peek() !== ")") {
          do args.push(conditional());
          while (peek() === "," && next());
        }
        expect(")");
        if (token !== "sum" && !Object.hasOwn(FUNCTIONS, token)) {
          throw new ExpressionError(`Unknown function "${token}"`);
        }
        if (
          token === "sum" &&
          (args.length !== 4 || args[0].kind !== "variable")
        ) {
          throw new ExpressionError(
            "sum needs (variable, from, to, expression)",
          );
        }
        return { kind: "call", name: token, args };
      }
      return { kind: "variable", name: token };
    }
    throw new ExpressionError(`Unexpected "${token}"`);
  };

  // ^ is right-associative and binds stronger than unary minus (-2^2 = -4)
  const power = (): Node => {
    const base = primary();
    if (peek() === "^") {
      next();
      return { kind: "binary", op: "^", left: base, right: unary() };
    }
    return base;
  };
  const unary = (): Node => {
    const token = peek();
    if (token === "-" || token === "+" || token === "!" || token === "not") {
      next();
      return { kind: "unary", op: token === "not" ? "!" : token, arg: unary() };
    }
    return power();
  };
  const product = binary(unary, { "*": "*", "/": "/", "%": "%" });
  const sum = binary(product, { "+": "+", "-": "-" });
  const comparison = binary(sum, {
    "<": "<",
    "<=": "<=",
    ">": ">",
    ">=": ">=",
    "==": "==",
    "!=": "!=",
  });
  const and = binary(comparison, { and: "&&", "&&": "&&" });
  const or = binary(and, { or: "||", "||": "||" });
  const conditional = (): Node => {
    const test = or();
    if (peek() !== "?") return test;
    next();
    const whenTrue = conditional();
    expect(":");
    return { kind: "conditional", test, whenTrue, whenFalse: conditional() };
  };

  const tree = conditional();
  if (position < tokens.length) {
    throw new ExpressionError(`Unexpected "${tokens[position]}"`);
  }
  return tree;
}

function evaluateNode(node: Node, scope: Record<string, number>): number {
  switch (node.kind) {
    case "number":
      return node.value;
    case "variable":
      if (!Object.hasOwn(scope, node.name)) {
        throw new ExpressionError(`Unknown variable "${node.name}"`);
      }
      return scope[node.name];
    case "unary": {
      const value = evaluateNode(node.arg, scope);
      if (node.op === "-") return -value;
      if (node.op === "!") return value ? 0 : 1;
      return value;
    }
    case "conditional":
      return evaluateNode(node.test, scope)
        ? evaluateNode(node.whenTrue, scope)
        : evaluateNode(node.whenFalse, scope);
    case "binary": {
      if (node.op === "&&") {
        return evaluateNode(node.left, scope) && evaluateNode(node.right, scope)
          ? 1
          : 0;
      }
      if (node.op === "||") {
        return evaluateNode(node.left, scope) || evaluateNode(node.right, scope)
          ? 1
          : 0;
      }
      const a = evaluateNode(node.left, scope);
      const b = evaluateNode(node.right, scope);
      switch (node.op) {
        case "+":
          return a + b;
        case "-":
          return a - b;
        case "*":
          return a * b;
        case "/":
          return a / b;
        case "%":
          return a % b;
        case "^":
          return a ** b;
        case "<":
          return a < b ? 1 : 0;
        case "<=":
          return a <= b ? 1 : 0;
        case ">":
          return a > b ? 1 : 0;
        case ">=":
          return a >= b ? 1 : 0;
        case "==":
          return a === b ? 1 : 0;
        default:
          return a !== b ? 1 : 0;
      }
    }
    case "call": {
      if (node.name === "sum") {
        const variable = (node.args[0] as { name: string }).name;
        const from = Math.ceil(evaluateNode(node.args[1], scope));
        const to = Math.floor(evaluateNode(node.args[2], scope));
        if (to - from + 1 > MAX_SUM_TERMS) {
          throw new ExpressionError(`sum over more than ${MAX_SUM_TERMS} terms`);
        }
        let total = 0;
        for (let k = from; k <= to; k++) {
          total += evaluateNode(node.args[3], { ...scope, [variable]: k });
        }
        return total;
      }
      return FUNCTIONS[node.name](
        ...node.args.map((arg) => evaluateNode(arg, scope)),
      );
    }
  }
}

/** Evaluates a formula with the given variables. */
export function evaluateExpression(
  source: string,
  scope: Record<string, number>,
): number {
  return evaluateNode(parseExpression(source), scope);
}

/** Names of the variables a formula uses (without the variables of sum()). */
export function expressionVariables(source: string): string[] {
  const names = new Set<string>();
  const walk = (node: Node, bound: Set<string>) => {
    switch (node.kind) {
      case "variable":
        if (!bound.has(node.name)) names.add(node.name);
        break;
      case "unary":
        walk(node.arg, bound);
        break;
      case "binary":
        walk(node.left, bound);
        walk(node.right, bound);
        break;
      case "conditional":
        walk(node.test, bound);
        walk(node.whenTrue, bound);
        walk(node.whenFalse, bound);
        break;
      case "call":
        if (node.name === "sum") {
          const variable = (node.args[0] as { name: string }).name;
          walk(node.args[1], bound);
          walk(node.args[2], bound);
          walk(node.args[3], new Set([...bound, variable]));
        } else {
          node.args.forEach((arg) => walk(arg, bound));
        }
        break;
    }
  };
  walk(parseExpression(source), new Set());
  return [...names];
}
