const store = require("./_prediction-store");
const applyCors = require("./_cors");

module.exports = async function handler(req, res) {
  if (applyCors(req, res)) return res.status(204).end();
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, message: "Method not allowed" });
  }

  try {
    const runtime = await store.runtime();
    const allowedEngine1Parents = new Set([
      "BASE_DEEP", "ASC_DEEP", "ASC_INNER", "ASC_FACE", "NAME_PREDICTIONS",
      "RABBIT_EXTRA_DEEP", "MATRIX_ARCANA", "SPECIFIC_PREDICTIONS_DETAILED", "RHD_HABITS"
    ]);
    const allowedEngine3Parents = new Set(["OREGURAM_QUESTIONS", "SHORT_CATEGORIES", "OREGU_EASY", "OREGURAM_SYMBOLS", "OREGU_BUCKET", "OREGU_BUCKET_LABEL", "OREGU_ARCHETYPE", "OREGU_ADVICE", "SPECIFIC_PREDICTIONS_DETAILED"]);
    const allowedEngine4Parents = new Set(["TAROT_MAJOR", "TAROT_MINOR", "TAROT_SELF_REFLECTION", "TAROT_SUIT_SELF", "TAROT_RANK_SELF", "RUNE_DATA", "RUNE_SELF_REFLECTION", "CRYSTAL_DATA"]);
    const predictions = (runtime.Predictions || [])
      .filter((record) =>
        record.status === "published" && !(record.data && record.data.mainVisible === false) && (
          (record.engineId === "engine1" && allowedEngine1Parents.has(record.parentId)) ||
          (record.engineId === "engine2" && record.parentId === "GOD_DATA") ||
          (record.engineId === "engine3" && allowedEngine3Parents.has(record.parentId)) ||
          (record.engineId === "engine4" && allowedEngine4Parents.has(record.parentId))
        )
      )
      .map((record) => ({
        id: record.id,
        engineId: record.engineId,
        parentId: record.parentId,
        title: record.title,
        content: record.content,
        status: record.status,
        data: {
          payload: record.data && record.data.payload ? record.data.payload : {},
          // Admin-only text must never be shipped to the public Main client.
          renderBlocks: record.data && Array.isArray(record.data.renderBlocks)
            ? record.data.renderBlocks.filter((block) => block && block.displayOn !== "admin")
            : []
        }
      }));
    res.setHeader("Cache-Control", "no-store, max-age=0, must-revalidate");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const customDisciplines = (runtime.Engines || [])
      .filter((engine) =>
        String(engine.id || "").indexOf("custom-") === 0 &&
        engine.status === "published" &&
        engine.data && engine.data.kind === "custom-discipline"
      )
      .map((engine) => ({
        id: engine.id,
        engineId: engine.engineId,
        title: engine.title,
        description: engine.description,
        status: "published",
        data: {
          kind: "custom-discipline",
          icon: engine.data.icon || "🔮",
          category: engine.data.category || "",
          inputs: engine.data.inputs,
          formula: engine.data.formula,
          rules: engine.data.rules,
          display: engine.data.display || {
            showScore: true, showResultTitle: true, showContent: true,
            showIcon: true, showDescription: true, showCategory: false, layout: "card"
          }
        }
      }));
    const customFeatures = (runtime.CustomFeatures || []).map((feature) => ({
      id: feature.id, engineId: feature.engineId, title: feature.title, description: feature.description,
      status: "published", data: feature.data
    }));
    return res.status(200).json({ ok: true, runtime: { Predictions: predictions, CustomDisciplines: customDisciplines, CustomFeatures: customFeatures } });
  } catch (error) {
    if (error.message === "GITHUB_TOKEN_NOT_CONFIGURED") {
      return res.status(503).json({ ok: false, code: error.message, message: "Prediction repository is not configured" });
    }
    return res.status(502).json({ ok: false, code: "PUBLIC_PREDICTIONS_UNAVAILABLE", message: "Unable to load published predictions" });
  }
};
