/* eslint-disable @typescript-eslint/no-require-imports */
// A light syntax check for lesson files: parses each file (TSX) and prints syntax errors only. No type checking,
// so it is fast and uses little memory:   node scripts/check-syntax.cjs src/lessons/<track>/<slug>.tsx ...
const fs = require("fs");
const path = require("path");
const ts = require("typescript");

let bad = 0;
for (const file of process.argv.slice(2)) {
  if (!fs.existsSync(file)) {
    console.log(`${file}: file not found`);
    bad++;
    continue;
  }
  const text = fs.readFileSync(file, "utf8");
  const out = ts.transpileModule(text, {
    fileName: path.basename(file),
    reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  });
  const errs = out.diagnostics || [];
  for (const d of errs) {
    const pos = d.file && d.start != null ? d.file.getLineAndCharacterOfPosition(d.start) : null;
    console.log(`${file}${pos ? `(${pos.line + 1},${pos.character + 1})` : ""}: ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`);
  }
  bad += errs.length;
  // Two rules that fail the build later and are cheap to see here.
  const isWidget = /[\\/]widgets[\\/]/.test(file);
  if (isWidget && !/^\s*["']use client["']/.test(text)) { console.log(`${file}: a widget file must start with "use client"`); bad++; }
  if (!isWidget && /\buse(State|Effect|Memo|Ref|Stepper|Phone)\s*\(/.test(text)) { console.log(`${file}: hooks are not allowed in a lesson file (move them to the widget file)`); bad++; }
  if (/Math\.random\(|Date\.now\(/.test(text)) { console.log(`${file}: Math.random() / Date.now() are not allowed`); bad++; }
  console.log(`${file}: ${text.split("\n").length} lines, ${errs.length} syntax error(s)`);
}
process.exit(bad ? 1 : 0);
