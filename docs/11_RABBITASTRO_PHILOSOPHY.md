# Rabbitastro Philosophy — The River of Mind

## Purpose

Rabbitastro uses numerology, symbolic systems, cards, runes, elements, and personal answers as starting points for self-understanding. A reading should help a person notice what may be moving beneath a decision, not dictate who they are or what must happen.

## Core principles

1. **Reflection, not verdict** — present readings as symbolic interpretations and possibilities, never as fixed facts about a person or their future.
2. **Explore the current beneath the surface** — help users examine inner drives, unacknowledged needs, fears, attachments, resistance, and competing values.
3. **Include both light and shadow** — discuss strengths and useful capacities alongside patterns that may restrict choice, without shaming or diagnosing.
4. **Connect, do not label** — interpret patterns in context; avoid reducing a person to one number, card, habit, or result.
5. **Return agency** — offer questions and practical options. The user remains the authority on their experience and decisions.
6. **Respect uncertainty** — use tentative language such as “อาจ”, “ลองสำรวจ”, and “สิ่งที่ควรตรวจสอบ”; distinguish symbolic meaning from evidence and real-world facts.
7. **Preserve system integrity** — changes to language and presentation must not alter calculation formulas, numeric codes, selection logic, stored inputs, or unrelated features unless separately approved.

## Reading structure

Where appropriate, every engine should guide the reader through:

- **Inner drive** — what may be motivating the current concern.
- **Unspoken need** — what the person may want but has not clearly acknowledged.
- **Fear or resistance** — what may be making movement difficult.
- **Shadow pattern** — a possible habit of thought or response worth examining.
- **Internal tension** — values or needs that may be pulling in different directions.
- **Possibility and choice** — what remains within the person's influence and what small, reversible step could be explored.

Not every reading must force all six sections. Use only what is relevant to the actual symbols, question, and available context.

## The River of Mind

The river is a metaphor for a changing inner life:

- Origin: experiences and memories that shape interpretation.
- Identity: beliefs, roles, values, and needs.
- Current: thoughts, emotions, impulses, and resistance.
- Direction: intentions and values.
- Crossroad: decisions and trade-offs.
- Destination: outcomes that become new experience and may reshape identity.

The observer is part of the river, not separate from it. Awareness is the process of noticing the current while remaining involved in life. This is a reflective metaphor, not a validated diagnostic or clinical model.

## Language rules

Prefer:
- “คำอ่านนี้อาจชวนให้สำรวจว่า…”
- “ลองตรวจสอบกับประสบการณ์จริงของคุณ…”
- “สิ่งนี้อาจเป็นได้ทั้งจุดแข็งและแรงต้าน ขึ้นอยู่กับบริบท…”
- “คุณยังมีสิทธิ์เลือก ทบทวน และเปลี่ยนแปลง…”

Avoid:
- Absolute predictions or claims of guaranteed events.
- Fixed personality labels based on a single result.
- Diagnoses or claims about hidden trauma without evidence.
- Commands that replace the user's judgment.
- Treating disagreement with a reading as denial or lack of self-awareness.

## Implementation note

assets/js/07-river-of-mind.js adds a shared reflective layer to the daily element card and the shared results area so that all currently rendered engines—including personal readings/RHD, deity readings, Oreguram, and Tarot/Rune—receive the same interpretive frame. It does not alter the source calculation engine or rewrite the underlying symbol dictionaries. Existing engine-specific interpretations remain the evidence/symbolic starting point; this layer adds a consistent reflection structure. A future content pass can rewrite individual dictionary entries in batches while preserving each code and its mapping.