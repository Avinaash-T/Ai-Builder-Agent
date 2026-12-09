const { GoogleGenAI, Type } = require("@google/genai");

const DESIGN_CATEGORIES = [
  "Complete house planning",
  "Architectural design",
  "Interior design",
  "Exterior design",
  "Individual room design",
  "Kitchen design",
  "Living room design",
  "Bedroom design",
  "Bathroom design",
  "Other custom requirements",
];

const VALID_WALLS = new Set(["top", "bottom", "left", "right"]);

function createOperationalError(status, message) {
  const error = new Error(message);
  error.status = status;
  error.isOperational = true;
  return error;
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !String(apiKey).trim()) {
    throw createOperationalError(
      503,
      "Gemini AI service is not configured. Add GEMINI_API_KEY in backend/.env to enable live AI generation."
    );
  }
  return new GoogleGenAI({ apiKey: String(apiKey).trim() });
}

function parseGeminiJson(rawText) {
  if (!rawText || typeof rawText !== "string") {
    throw createOperationalError(
      502,
      "AI service returned an empty response. Please try again."
    );
  }
  try {
    return JSON.parse(rawText);
  } catch {
    throw createOperationalError(
      502,
      "AI service returned an invalid structured response. Please try again."
    );
  }
}

function mapGeminiApiError(error) {
  if (error && error.isOperational) {
    return error;
  }

  const status = Number(error?.status || error?.code || 0);
  const rawMsg = String(error?.message || "");
  const safeMsg = rawMsg.replace(/AIza[0-9A-Za-z_-]+/g, "[REDACTED]");
  console.error("Gemini API error:", { status, message: safeMsg.slice(0, 300) });
  const msg = rawMsg.toLowerCase();

  if (status === 429 || msg.includes("quota") || msg.includes("resource_exhausted") || msg.includes("rate limit")) {
    return createOperationalError(
      429,
      "Gemini API quota or rate limit reached. Please wait a moment and try again."
    );
  }

  if (status === 401 || status === 403 || msg.includes("api key") || msg.includes("permission_denied")) {
    return createOperationalError(
      503,
      "Gemini AI service authentication failed. Please verify the server configuration."
    );
  }

  if (status === 404 || msg.includes("not_found") || msg.includes("no longer available")) {
    return createOperationalError(
      503,
      "Configured Gemini AI model is unavailable. Please update GEMINI_MODEL in backend/.env."
    );
  }

  if (status === 503 || msg.includes("unavailable") || msg.includes("high demand")) {
    return createOperationalError(
      503,
      "Gemini AI service is temporarily experiencing high demand. Please try again in a few seconds."
    );
  }

  return createOperationalError(
    502,
    "Gemini AI service request failed. Please try again shortly."
  );
}

function isModelUnavailableError(error) {
  const status = Number(error?.status || error?.code || 0);
  const msg = String(error?.message || "").toLowerCase();
  return status === 404 || msg.includes("not_found") || msg.includes("no longer available");
}

function isTransientBusyError(error) {
  const status = Number(error?.status || error?.code || 0);
  const msg = String(error?.message || "").toLowerCase();
  return status === 503 || msg.includes("unavailable") || msg.includes("high demand");
}

async function generateWithRetry(ai, model, contents, config) {
  try {
    return await ai.models.generateContent({ model, contents, config });
  } catch (error) {
    if (isTransientBusyError(error)) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return ai.models.generateContent({ model, contents, config });
    }
    throw error;
  }
}

async function generateStructuredContent(ai, { contents, config }) {
  const configuredModel = getModelName();
  try {
    return await generateWithRetry(ai, configuredModel, contents, config);
  } catch (error) {
    if (isModelUnavailableError(error) && configuredModel !== DEFAULT_FALLBACK_MODEL) {
      console.warn(
        `Configured Gemini model '${configuredModel}' is unavailable; retrying with '${DEFAULT_FALLBACK_MODEL}'.`
      );
      try {
        return await generateWithRetry(ai, DEFAULT_FALLBACK_MODEL, contents, config);
      } catch (fallbackError) {
        throw mapGeminiApiError(fallbackError);
      }
    }

    throw mapGeminiApiError(error);
  }
}

const DEFAULT_FALLBACK_MODEL = "gemini-3.5-flash-lite";

function getModelName() {
  return process.env.GEMINI_MODEL || DEFAULT_FALLBACK_MODEL;
}

function round2(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100) / 100;
}

function clamp(num, min, max) {
  return Math.min(Math.max(num, min), max);
}

function sanitizeOpenings(items) {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item) => item && VALID_WALLS.has(String(item.wall || "").toLowerCase()))
    .map((item) => ({
      wall: String(item.wall).toLowerCase(),
      offsetRatio: clamp(Number(item.offsetRatio) || 0.5, 0.12, 0.88),
    }));
}

/**
 * Ensures structured 2D floor-plan coordinates stay valid and proportional for SVG rendering.
 */
function normalizeFloorPlanOutline(rawOutline, fallbackTitle) {
  const canvasWidth = clamp(Number(rawOutline?.canvasWidth) || 40, 10, 200);
  const canvasHeight = clamp(Number(rawOutline?.canvasHeight) || 30, 10, 200);
  const unit = typeof rawOutline?.unit === "string" && rawOutline.unit.trim()
    ? rawOutline.unit.trim().slice(0, 12)
    : "ft";

  const rawRooms = Array.isArray(rawOutline?.rooms) ? rawOutline.rooms : [];
  const rooms = rawRooms
    .filter((room) => room && typeof room.name === "string" && room.name.trim())
    .slice(0, 24)
    .map((room, index) => {
      const x = clamp(Number(room.x) || 0, 0, Math.max(0, canvasWidth - 2));
      const y = clamp(Number(room.y) || 0, 0, Math.max(0, canvasHeight - 2));
      const width = clamp(
        Number(room.width) || Math.max(4, canvasWidth / 3),
        2,
        canvasWidth - x
      );
      const height = clamp(
        Number(room.height) || Math.max(4, canvasHeight / 3),
        2,
        canvasHeight - y
      );

      return {
        name: room.name.trim().slice(0, 60) || `Zone ${index + 1}`,
        zone: typeof room.zone === "string" && room.zone.trim()
          ? room.zone.trim().slice(0, 40)
          : "Living",
        x: round2(x),
        y: round2(y),
        width: round2(width),
        height: round2(height),
        dimensionsLabel:
          typeof room.dimensionsLabel === "string" && room.dimensionsLabel.trim()
            ? room.dimensionsLabel.trim().slice(0, 40)
            : `${round2(width)} × ${round2(height)} ${unit}`,
        doors: sanitizeOpenings(room.doors),
        windows: sanitizeOpenings(room.windows),
      };
    });

  return {
    title:
      typeof rawOutline?.title === "string" && rawOutline.title.trim()
        ? rawOutline.title.trim().slice(0, 120)
        : fallbackTitle || "Conceptual 2D Layout Outline",
    unit,
    canvasWidth: round2(canvasWidth),
    canvasHeight: round2(canvasHeight),
    orientation:
      typeof rawOutline?.orientation === "string" && rawOutline.orientation.trim()
        ? rawOutline.orientation.trim().slice(0, 80)
        : "North-up conceptual orientation",
    rooms,
  };
}

function buildContextSummary({ project, category, answers, customFocus }) {
  return JSON.stringify(
    {
      designCategory: category,
      customFocus: customFocus || null,
      projectDetails: project
        ? {
            projectName: project.project_name,
            plotAreaSqFt: project.plot_area,
            builtupAreaSqFt: project.builtup_area,
            budgetLakhsINR: project.budget,
            planningFocus: project.planning_focus,
            floors: project.floors,
            bedrooms: project.bedrooms,
            bathrooms: project.bathrooms,
            parkingRequired: Boolean(project.parking),
            gardenRequired: Boolean(project.garden),
            location: project.location,
          }
        : null,
      collectedAnswers: Array.isArray(answers) ? answers : [],
    },
    null,
    2
  );
}

const QUESTIONNAIRE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    readyToGenerate: { type: Type.BOOLEAN },
    summary: { type: Type.STRING },
    missingTopics: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          question: { type: Type.STRING },
          inputType: { type: Type.STRING },
          placeholder: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          required: { type: Type.BOOLEAN },
          reason: { type: Type.STRING },
        },
        required: ["id", "question", "inputType", "required"],
      },
    },
  },
  required: ["readyToGenerate", "summary", "missingTopics", "questions"],
};

const RECOMMENDATION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    design_style: { type: Type.STRING },
    overview: { type: Type.STRING },
    floor_plan_description: { type: Type.STRING },
    architectural_suggestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    room_arrangements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          room: { type: Type.STRING },
          dimensions: { type: Type.STRING },
          placement: { type: Type.STRING },
          notes: { type: Type.STRING },
        },
        required: ["room", "dimensions", "placement", "notes"],
      },
    },
    interior_suggestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    exterior_suggestions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    material_recommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          element: { type: Type.STRING },
          material: { type: Type.STRING },
          rationale: { type: Type.STRING },
        },
        required: ["element", "material", "rationale"],
      },
    },
    cost_breakdown: {
      type: Type.OBJECT,
      properties: {
        currency: { type: Type.STRING },
        material_cost: { type: Type.NUMBER },
        labour_cost: { type: Type.NUMBER },
        interior_cost: { type: Type.NUMBER },
        electrical_cost: { type: Type.NUMBER },
        plumbing_cost: { type: Type.NUMBER },
        other_cost: { type: Type.NUMBER },
        total_cost: { type: Type.NUMBER },
        budget_guidance: { type: Type.STRING },
      },
      required: [
        "currency",
        "material_cost",
        "labour_cost",
        "interior_cost",
        "electrical_cost",
        "plumbing_cost",
        "other_cost",
        "total_cost",
        "budget_guidance",
      ],
    },
    assumptions_and_limitations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    floor_plan_outline: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        unit: { type: Type.STRING },
        canvasWidth: { type: Type.NUMBER },
        canvasHeight: { type: Type.NUMBER },
        orientation: { type: Type.STRING },
        rooms: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              zone: { type: Type.STRING },
              x: { type: Type.NUMBER },
              y: { type: Type.NUMBER },
              width: { type: Type.NUMBER },
              height: { type: Type.NUMBER },
              dimensionsLabel: { type: Type.STRING },
              doors: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    wall: { type: Type.STRING },
                    offsetRatio: { type: Type.NUMBER },
                  },
                  required: ["wall", "offsetRatio"],
                },
              },
              windows: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    wall: { type: Type.STRING },
                    offsetRatio: { type: Type.NUMBER },
                  },
                  required: ["wall", "offsetRatio"],
                },
              },
            },
            required: ["name", "zone", "x", "y", "width", "height", "dimensionsLabel"],
          },
        },
      },
      required: ["title", "unit", "canvasWidth", "canvasHeight", "orientation", "rooms"],
    },
  },
  required: [
    "design_style",
    "overview",
    "floor_plan_description",
    "architectural_suggestions",
    "room_arrangements",
    "interior_suggestions",
    "exterior_suggestions",
    "material_recommendations",
    "cost_breakdown",
    "assumptions_and_limitations",
    "floor_plan_outline",
  ],
};

/**
 * Generates dynamic, category-adaptive follow-up questions based on known project details
 * and previous customer answers.
 */
async function generateFollowUpQuestions({ project, category, answers = [], round = 1, customFocus }) {
  const ai = getGeminiClient();
  const contextJson = buildContextSummary({ project, category, answers, customFocus });

  const prompt = `You are BUILD-KNOT, an architectural and home-planning AI assistant.
Analyze the customer's selected design category, known project fields, and any answers already provided below.

Rules:
1. Ask ONLY questions relevant to "${category}" that have NOT already been answered.
2. Do NOT ask irrelevant questions (for example, do not ask about exterior garden or multi-floor parking for a Kitchen/Bathroom/Living room interior design unless relevant).
3. Identify missing constraints such as plot/room dimensions, family lifestyle needs, preferred architectural/interior style, colour palette, furniture, doors/windows/ventilation, lighting, budget allocation, or location/climate.
4. Return at most 4 concise follow-up questions per round.
5. For inputType, use only "text", "number", or "select" (when using "select", provide 3-6 concise options).
6. If enough information is already available to generate a thoughtful conceptual plan (or round >= 3), set readyToGenerate to true and return an empty questions array or at most 1 optional refinement question.

Customer context:
${contextJson}
Current questionnaire round: ${round}`;

  const response = await generateStructuredContent(ai, {
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: QUESTIONNAIRE_SCHEMA,
      temperature: 0.4,
    },
  });

  const parsed = parseGeminiJson(response?.text);
  const questions = Array.isArray(parsed.questions)
    ? parsed.questions.slice(0, 4).map((q, idx) => ({
        id: String(q.id || `q_${round}_${idx + 1}`).slice(0, 60),
        question: String(q.question || "").trim(),
        inputType: ["text", "number", "select"].includes(q.inputType) ? q.inputType : "text",
        placeholder: typeof q.placeholder === "string" ? q.placeholder : "",
        options: Array.isArray(q.options) ? q.options.slice(0, 8) : [],
        required: Boolean(q.required),
        reason: typeof q.reason === "string" ? q.reason : "",
      }))
    : [];

  return {
    readyToGenerate: Boolean(parsed.readyToGenerate) || questions.length === 0,
    summary: String(parsed.summary || "Reviewing your requirements."),
    missingTopics: Array.isArray(parsed.missingTopics) ? parsed.missingTopics : [],
    questions,
  };
}

/**
 * Generates structured home-planning recommendations, preliminary cost breakdown,
 * and a proportional 2D conceptual floor-plan / room-layout outline for SVG rendering.
 */
async function generateHomeDesignPlan({ project, category, answers = [], customFocus }) {
  const ai = getGeminiClient();
  const contextJson = buildContextSummary({ project, category, answers, customFocus });

  const prompt = `You are BUILD-KNOT, an architectural and home-planning AI assistant.
Generate a structured conceptual design recommendation for the customer's requirements below.

Strict requirements:
1. Tailor every section specifically to the selected category ("${category}") and the customer's budget, plot/room dimensions, floors, location, and questionnaire answers.
2. Provide a non-empty, proportional 2D conceptual floor_plan_outline in feet ("ft") where all rooms/zones fit inside canvasWidth x canvasHeight without exceeding bounds, do not overlap, and correspond directly to the customer's requested spaces (e.g., for Kitchen design show kitchen zones like Wet Sink Zone, Cooking Hob Zone, Prep Island/Counter, Pantry, Utility; for Complete House Planning show Living Room, Kitchen, Bedrooms, Bathrooms, Circulation/Hall, Balcony/Parking as applicable).
3. Include realistic door and window wall markers ("top", "bottom", "left", "right" with offsetRatio 0.15 to 0.85) on each room where appropriate.
4. For cost_breakdown, provide approximate preliminary planning numbers in INR (matching the customer's budget scale — remember project.budget in Lakhs INR means 1 Lakh = 100000 INR) across material_cost, labour_cost, interior_cost, electrical_cost, plumbing_cost, other_cost, and total_cost. Do NOT claim these are verified builder quotes.
5. In assumptions_and_limitations, explicitly state that both the conceptual 2D layout and the cost breakdown are preliminary guidance only, not certified architectural drawings, structural engineering approvals, or verified contractor quotations.
6. Only include exterior_suggestions when relevant to the selected category (otherwise provide a brief note or empty array).

Customer context:
${contextJson}`;

  const response = await generateStructuredContent(ai, {
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: RECOMMENDATION_SCHEMA,
      temperature: 0.5,
    },
  });

  const parsed = parseGeminiJson(response?.text);
  const cost = parsed.cost_breakdown || {};
  const materialCost = round2(cost.material_cost);
  const labourCost = round2(cost.labour_cost);
  const interiorCost = round2(cost.interior_cost);
  const electricalCost = round2(cost.electrical_cost);
  const plumbingCost = round2(cost.plumbing_cost);
  const otherCost = round2(cost.other_cost);
  const computedSum = round2(
    materialCost + labourCost + interiorCost + electricalCost + plumbingCost + otherCost
  );
  const totalCost = round2(cost.total_cost) || computedSum;

  const normalizedOutline = normalizeFloorPlanOutline(
    parsed.floor_plan_outline,
    `${category} — Conceptual Outline`
  );

  const disclaimer =
    "Preliminary guidance only: This conceptual 2D layout and cost estimate are AI-assisted planning references, not certified architectural drawings, structural designs, or verified contractor quotations.";
  const rawAssumptions = Array.isArray(parsed.assumptions_and_limitations)
    ? parsed.assumptions_and_limitations.filter((x) => typeof x === "string" && x.trim())
    : [];
  const assumptions = rawAssumptions.some((item) =>
    item.toLowerCase().includes("preliminary")
  )
    ? rawAssumptions
    : [disclaimer, ...rawAssumptions];

  return {
    design_style: String(parsed.design_style || `${category} Concept`).slice(0, 120),
    overview: String(parsed.overview || ""),
    floor_plan_description: String(parsed.floor_plan_description || ""),
    architectural_suggestions: Array.isArray(parsed.architectural_suggestions)
      ? parsed.architectural_suggestions
      : [],
    room_arrangements: Array.isArray(parsed.room_arrangements)
      ? parsed.room_arrangements
      : [],
    interior_suggestions: Array.isArray(parsed.interior_suggestions)
      ? parsed.interior_suggestions
      : [],
    exterior_suggestions: Array.isArray(parsed.exterior_suggestions)
      ? parsed.exterior_suggestions
      : [],
    material_recommendations: Array.isArray(parsed.material_recommendations)
      ? parsed.material_recommendations
      : [],
    cost_breakdown: {
      currency: "INR",
      material_cost: materialCost,
      labour_cost: labourCost,
      interior_cost: interiorCost,
      electrical_cost: electricalCost,
      plumbing_cost: plumbingCost,
      other_cost: otherCost,
      total_cost: totalCost,
      budget_guidance: String(cost.budget_guidance || ""),
    },
    assumptions_and_limitations: assumptions,
    floor_plan_outline: normalizedOutline,
  };
}

module.exports = {
  DESIGN_CATEGORIES,
  normalizeFloorPlanOutline,
  parseGeminiJson,
  mapGeminiApiError,
  generateFollowUpQuestions,
  generateHomeDesignPlan,
};
