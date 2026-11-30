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
- Numeric variables only; variable names use ASCII letters, digits, and underscore.
- Operators: `+`, `-`, `*`, `/`, `%`, `^`, parentheses.
- Safe functions: `min`, `max`, `abs`, `floor`, `ceil`, `round`.
- No JavaScript, property access, assignment, loops, eval, or arbitrary function calls.
- Division/modulo by zero and non-finite / extreme results are rejected.

## Interpretation rules
Supported comparisons: `eq`, `gt`, `gte`, `lt`, `lte`, `between`. Rules are evaluated in ascending priority; the first match supplies the prediction.

## Publication
A new discipline must be saved as Draft, pass validation and preview, then be published. It must not appear on Main until the public runtime explicitly exposes it. Existing engines 1–4 and their formulas remain unchanged.

## Scope note
This is the isolated calculation core. Admin CRUD screens, server-side validation, public runtime exposure, and dynamic Main UI are separate integration steps and must be completed and tested before describing the feature as end-to-end ready.
