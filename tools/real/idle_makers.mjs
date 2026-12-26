// node tools/real/idle_makers.mjs (from the repository root). TypeScript 7, with the game's own tsconfig.
// A generator does nothing until somebody goes through it. Follow the value, including through local variables
// and helper parameters. Check callers of functions that return it in their own right.
import { API, SignatureKind, TypeFlags } from "typescript/unstable/sync";
import { SyntaxKind as K } from "typescript/unstable/ast";
import path from "node:path";

const api = new API();
try {
  const project = api.updateSnapshot({ openProjects: [path.resolve("tsconfig.json")] }).getProjects()[0];
  const { checker, program } = project;
  const seen = new Map(), bindings = new Map();
  function maker(t) {
    if (!t) return false;
    if (!seen.has(t.id)) seen.set(t.id, t.isUnionType() || t.isIntersectionType() ? t.getTypes().some(maker) : ["Generator", "AsyncGenerator"].includes(t.getSymbol()?.name));
    return seen.get(t.id);
  }
  function used(id) {
    const symbol = checker.getSymbolAtLocation(id);
    if (!symbol) return false;
    if (!bindings.has(symbol.id)) {
      bindings.set(symbol.id, false);
      const uses = [];
      function visit(n) {
        if (n !== id && n.kind === K.Identifier && n.text === id.text) uses.push(n);
        n.forEachChild(visit);
      }
      visit(id.getSourceFile());
      const refs = checker.getSymbolAtLocation(uses);
      bindings.set(symbol.id, uses.some((n, i) => {
        const prop = n.parent.kind === K.PropertyAccessExpression && n.parent.name === n;
        const decl = refs[i]?.valueDeclaration, same = decl && decl.path === symbol.valueDeclaration?.path && decl.index === symbol.valueDeclaration.index;
        return (refs[i]?.id === symbol.id || same) && runs(prop ? n.parent : n);
      }));
    }
    return bindings.get(symbol.id);
  }
  // Iterating an array of generators only visits the objects. The loop body must advance each one.
  const collection = n => n.kind === K.ArrayLiteralExpression || ["Array", "ReadonlyArray", "Set", "Map"].includes(checker.getTypeAtLocation(n)?.getSymbol()?.name);
  function handed(call, n) {
    if (call.expression === n) return runs(call);
    const name = call.expression.getText();
    if (/^(Array\.from|Array\.fromAsync|Promise\.(all|allSettled|race|any)|Set|Map)$/.test(name)) return !collection(n) || runs(call);
    if (name === "Promise.resolve") return runs(call);
    const fn = checker.getResolvedSignature(call)?.declaration?.resolve();
    // The picture queue stores the generator with its callbacks. turns.ts advances q.w in some().
    if (fn?.getSourceFile().fileName.endsWith("/real/turns.ts") && fn.parent?.name?.text === "pictures") return call.arguments[0] === n;
    const param = fn?.parameters?.[call.arguments.indexOf(n)];
    return !!param && (fn.body ? used(param.name) : /\b(Iterable|Iterator|Generator)/.test(param.getText()));
  }
  function returns(fn) {
    // In particular, () => make() is legal as a () => void (forEach, event handlers, etc.).
    const context = checker.getContextualType(fn);
    const signatures = context && checker.getSignaturesOfType(context, SignatureKind.Call);
    if (signatures?.length && signatures.every(s => checker.getReturnTypeOfSignature(s)?.flags & TypeFlags.Void)) return false;
    if (fn.parent.kind === K.CallExpression) {
      const call = fn.parent;
      if (/\.(map|then|catch)$/.test(call.expression.getText())) return runs(call);
      const receiver = checker.getResolvedSignature(call)?.declaration?.resolve();
      const parameter = receiver?.parameters?.[call.arguments.indexOf(fn)];
      if (receiver?.body && parameter) return used(parameter.name);
    }
    return true;
  }
  function runs(n) {
    const p = n.parent;
    switch (p.kind) {
      case K.ParenthesizedExpression: case K.NonNullExpression: case K.AsExpression: case K.SatisfiesExpression:
      case K.TypeAssertionExpression: case K.AwaitExpression: return runs(p);
      case K.ConditionalExpression: return p.condition !== n && runs(p);
      case K.BinaryExpression:
        if (p.right === n && [K.EqualsToken, K.QuestionQuestionEqualsToken, K.BarBarEqualsToken].includes(p.operatorToken.kind)) return used(p.left.name ?? p.left) || runs(p);
        return (p.right === n || [K.QuestionQuestionToken, K.BarBarToken].includes(p.operatorToken.kind)) && runs(p);
      case K.YieldExpression: return !!p.asteriskToken;
      case K.ForOfStatement: {
        if (p.expression !== n) return false;
        const id = p.initializer.declarations?.[0]?.name ?? p.initializer;
        return !collection(n) || used(id);
      }
      case K.SpreadElement: return !collection(n) || runs(p);
      case K.ArrayLiteralExpression: return runs(p);
      case K.VariableDeclaration: return p.name.kind === K.ArrayBindingPattern || used(p.name);
      case K.PropertyAccessExpression: {
        if (p.expression !== n || p.parent.kind !== K.CallExpression) return false;
        if (p.name.text === "next") return true;
        if (["catch", "finally"].includes(p.name.text)) return runs(p.parent);
        if (!["then", "map", "forEach"].includes(p.name.text)) return false;
        const id = p.parent.arguments[0]?.parameters?.[0]?.name;
        return !!id && used(id);
      }
      case K.PropertyAssignment: {
        const owner = p.parent.parent;
        if (owner.kind !== K.BinaryExpression && owner.kind !== K.VariableDeclaration) return false;
        const obj = owner.left ?? owner.name;
        const t = checker.getTypeAtLocation(obj), prop = t && checker.getPropertyOfType(checker.getNonNullableType(t), p.name.getText());
        const id = prop?.valueDeclaration?.resolve()?.name;
        return !!id && used(id);
      }
      case K.CallExpression: case K.NewExpression: return handed(p, n);
      case K.ArrowFunction: return returns(p);
      case K.ReturnStatement: {
        let f = p.parent;
        while (f && !f.parameters) f = f.parent;
        return !!f && (f.kind === K.ArrowFunction || f.kind === K.FunctionExpression ? returns(f) : !f.asteriskToken);
      }
      default: return false;
    }
  }
  let calls = 0, makers = 0, files = 0, idle = 0;
  for (const name of project.rootFiles) {
    if (!/\.[cm]?tsx?$/.test(name) || name.endsWith(".d.ts")) continue;
    const file = program.getSourceFile(name), list = [];
    function walk(n) { if (n.kind === K.CallExpression) list.push(n); n.forEachChild(walk); }
    walk(file); files++; calls += list.length;
    const types = checker.getTypeAtLocation(list);
    list.forEach((n, i) => {
      if (!maker(types[i])) return;
      makers++;
      if (runs(n)) return;
      const { line, character } = file.getLineAndCharacterOfPosition(n.getStart());
      console.error(path.relative(".", name) + ":" + (line + 1) + ":" + (character + 1), "idle generator", n.getText().slice(0, 100));
      idle++;
    });
  }
  console.log({ files, calls, makers, idle });
  if (idle) process.exitCode = 1;
} finally { api.close(); }
