# Custom Divination Builder — Technical Design

Branch: `test-matrix-of-destiny-rhd`

## Purpose
Create independent divination disciplines without changing the four legacy engines. Each custom discipline is stored as an Engine record with an ID prefixed by `custom-`.

## Definition shape
```json
{
  "kind": "custom-discipline",
  "inputs": [
    {"key":"birth_day","label":"วันเกิด","type":"number","required":true}
  ],
  "formula": "birth_day * 3 + 7",
  "rules": [
    {"operator":"between","value":1,"max":20,"priority":10,"title":"ผลลัพธ์ตัวอย่าง","content":"ข้อความคำทำนาย"}
  ]
}
```

## Formula language
- Numeric variables only; variable names use ASCII letters, digits, and underscore. Number, numeric select, and yes/no inputs can feed formulas; text/date fields are collected as context only and cannot be used in arithmetic.
- Operators: `+`, `-`, `*`, `/`, `%`, `^`, parentheses.
- Safe functions: `min`, `max`, `abs`, `floor`, `ceil`, `round`.
- No JavaScript, property access, assignment, loops, eval, or arbitrary function calls.
- Division/modulo by zero and non-finite / extreme results are rejected.

## Interpretation rules
Supported comparisons: `eq`, `gt`, `gte`, `lt`, `lte`, `between`. Rules are evaluated in ascending priority; the first match supplies the prediction.

## Publication
A new discipline must be saved as Draft, pass server-side validation and a matching Preview, then be published. Editing an already published discipline stores its working definition under `data.draftDefinition` while leaving the published definition live; publishing promotes the draft definition. Hiding sets the custom engine inactive without deleting its data. It must not appear on Main until the public runtime explicitly exposes it. Existing engines 1–4 and their formulas remain unchanged.

## Tests\nRun `node --test tests/custom-discipline-core.test.js` in a Node 20+ environment. The test file covers arithmetic, safe function allowlists, rule selection, definition validation, and server-side record validation.\n\n## Implementation and verification status
The current branch includes the Admin builder, server-side definition validation, separate draft storage for an already-published discipline, publish/hide actions, public runtime exposure, and dynamic Main tabs/forms/results. Formula-core tests are provided in `tests/custom-discipline-core.test.js`. Browser end-to-end verification and a full repository test run remain outstanding; do not treat this as production-ready until those checks pass.
