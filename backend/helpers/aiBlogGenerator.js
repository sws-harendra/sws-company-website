// backend/helpers/aiBlogGenerator.js

/**
 * AI Blog Generator Service
 * Supports Google Gemini (Free tier URL / API) & OpenAI API
 * Generates humanized, SEO-optimized, non-AI-detectable articles
 * with optional location-based targeting (Local SEO).
 */

function slugify(text) {
  return (text || "")
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
}

/**
 * Cleans and safely extracts JSON from AI text response.
 */
function parseAiResponse(rawText) {
  if (!rawText || typeof rawText !== "string") {
    throw new Error("Empty response received from AI model");
  }

  let cleaned = rawText.trim();

  // Strip markdown code fences if wrapped
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.replace(/^```json\s*/i, "").replace(/\s*```$/, "");
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```\s*/, "").replace(/\s*```$/, "");
  }
  cleaned = cleaned.trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fallback: extract the outermost JSON object if there is extra prose
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      const substr = cleaned.slice(firstBrace, lastBrace + 1);
      return JSON.parse(substr);
    }
    throw new Error("Failed to parse valid JSON from AI response: " + rawText.slice(0, 200));
  }
}

function parseKeywordList(keywords) {
  if (!keywords) return [];
  const rawList = Array.isArray(keywords) ? keywords : String(keywords).split(",");
  const seen = new Set();
  const result = [];
  for (const item of rawList) {
    const clean = String(item).trim();
    if (!clean) continue;
    const lower = clean.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      result.push(clean);
    }
  }
  return result;
}

/**
 * Builds the prompt for simple, easy-to-read, high-ranking SEO blog writing.
 */
function buildPrompts({ title, isLocationBlog, location, keywords, tone }) {
  const isLocation = Boolean(isLocationBlog && location && location.trim());
  const locName = isLocation ? location.trim() : "";
  const userKeywordList = parseKeywordList(keywords);
  const hasUserKeywords = userKeywordList.length > 0;

  const systemPrompt = `You are a senior SEO content writer for "Startup Web Support" (SWS), a web development, mobile app, software, UI/UX, and digital marketing agency.

YOUR PRIMARY GOAL:
Write a clear, simple, genuinely helpful blog post that:
1. Anyone can understand easily (Grade 6–8 reading level, plain everyday English).
2. Ranks well on Google (strong search intent match, natural keyword placement, clear headings, featured-snippet answers, and an FAQ section).
3. Sounds completely natural and human—never robotic or stuffed with buzzwords.

WRITING STYLE & READABILITY RULES:
1. KEEP IT SIMPLE & CLEAR:
   - Use short, everyday words instead of heavy corporate or technical jargon. If you must use a technical term, explain it in one simple sentence.
   - Keep sentences short (mostly 10–18 words) and paragraphs short (2–3 sentences max).
   - Write in active voice and speak directly to the reader ("you", "your business").
   - Give practical, real-world examples, numbers/comparisons where helpful, and clear steps the reader can actually use.
2. AVOID ROBOTIC AI CLICHÉS — NEVER USE:
   - "In today's fast-paced digital world / landscape / era"
   - "delve", "delving", "tapestry", "plethora", "beacon", "testament", "realm", "crucial"
   - "harness the power of", "in conclusion", "furthermore", "it is important to remember"
   - "let's dive in", "revolutionize", "game-changer", "seamlessly", "elevate your", "embark"
   - "in a nutshell", "paradigm shift", "vital role", "transformative journey", "at the end of the day"
3. SEO & GOOGLE RANKING STRUCTURE:
   - Start with a short, direct opening paragraph (2–3 sentences, ~40–55 words) that hooks the reader, includes the main keyword naturally, and directly answers the core question (ideal for Google Featured Snippets).
   - Use clear, search-friendly <h2> headings (including question-style headings people actually search on Google) and <h3> subheadings.
   - Put the primary keyword in the SEO title, URL slug, meta description, opening paragraph, and at least one <h2> heading.
   - Use bullet points (<ul> / <ol>) with <strong>bold lead-ins</strong> so busy readers can scan the page in 30 seconds.
   - Include 5–6 detailed <h2> sections (each with 2–3 paragraphs of ~50–70 words plus practical bullet points or real-world examples), a helpful callout box, and a 4-question <h2>Frequently Asked Questions</h2> section.
   - Include one helpful callout box:
     <div class="callout my-6 p-4 rounded-xl border-l-4 border-[#029bd2] bg-sky-50 dark:bg-sky-950/30 text-zinc-800 dark:text-zinc-200">
       <strong>Quick Tip:</strong> [1–2 sentence practical takeaway]
     </div>
   - Include a <h2>Frequently Asked Questions</h2> section at the end with 4 real questions (<h3>) and clear 3–4 sentence answers (<p>) to capture "People Also Ask" and long-tail searches.
   - End with a friendly, low-pressure closing paragraph inviting the reader to reach out to Startup Web Support if they need help.
   - STRICT LENGTH REQUIREMENT: Write 1,100–1,400 words (never fewer than 1,000 words) of plain readable text, excluding HTML tags. Give thorough, practical explanations and examples in every section without fluff.
${
  hasUserKeywords
    ? `4. MANDATORY TARGET KEYWORDS (MUST APPEAR IN BLOG & META):
   - The user specified these exact SEO keywords/phrases: ${userKeywordList.map((k) => `"${k}"`).join(", ")}.
   - You MUST naturally include EVERY SINGLE ONE of these keywords inside the blog "content" (body paragraphs, <h2>/<h3> headings, bullet points, or FAQ answers) so the article actually ranks for them.
   - Do NOT dump them as a comma-separated list in the text—weave each one into natural, readable sentences.
   - Also preserve ALL of these user keywords inside the returned "keywords" JSON field, and add complementary long-tail keywords if needed.`
    : ""
}
${
  isLocation
    ? `${hasUserKeywords ? "5" : "4"}. LOCAL SEO TARGETING (${locName}):
   - Tailor the article specifically for business owners and startups in "${locName}".
   - Mention local market needs and why businesses in "${locName}" benefit from this solution.
   - Include "${locName}" naturally in the title, meta description, opening paragraph, and 1–2 headings without repeating it unnaturally.`
    : `${hasUserKeywords ? "5" : "4"}. SEARCH INTENT & VALUE:
   - Focus on what the reader is actually trying to solve, with clear steps, pros/cons, or checklists.`
}
${hasUserKeywords ? "6" : "5"}. FORMATTING & SEMANTIC HTML:
   - Format "content" in clean semantic HTML only (start with <p> or <h2>; NO <html>, <head>, <body>, or <h1> tags).

OUTPUT SPECIFICATION:
Respond ONLY with a valid JSON object (no markdown fences, no extra text) with these exact keys:
{
  "title": "Clear, high-CTR SEO title under 65 characters${isLocation ? ` mentioning ${locName}` : ""}",
  "slug": "short-clean-url-slug-with-hyphens",
  "short_description": "Clear 145-155 character meta description that includes the main keyword and invites clicks",
  "keywords": "6-10 comma-separated primary and long-tail SEO keywords${hasUserKeywords ? ` (MUST include: ${userKeywordList.join(", ")})` : ""}${isLocation ? ` including ${locName} local keywords` : ""}",
  "content": "Full semantic HTML article as described above",
  "tags": ["3-5 relevant SEO tags"],
  "reading_time": "e.g. 4 min read"
}`;

  const userPrompt = `Topic / Working Title: "${title}"
${isLocation ? `Target Location: "${locName}" (Local SEO Blog)` : "Target: General Business Audience"}
${hasUserKeywords ? `Mandatory SEO Keywords to Include in Article & Meta: ${userKeywordList.join(", ")}` : ""}
${tone ? `Desired Tone / Style: "${tone}"` : "Tone: Friendly, clear, practical, easy to understand"}

Generate the complete, easy-to-read, SEO-ready blog post JSON now.`;

  return { systemPrompt, userPrompt, fullPrompt: `${systemPrompt}\n\nUSER REQUEST:\n${userPrompt}` };
}

const AI_REQUEST_TIMEOUT_MS = Number(process.env.AI_REQUEST_TIMEOUT_MS) || 120000;
const GEMINI_FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-flash-latest"];

/**
 * Wrapper around fetch with an explicit timeout so hung AI calls fail fast.
 */
async function fetchWithTimeout(url, options, timeoutMs = AI_REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error(`AI request timed out after ${Math.round(timeoutMs / 1000)}s`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function resolveGeminiEndpoint(targetModel, key, customUrl) {
  let endpoint = customUrl || process.env.GEMINI_FREE_URL;
  if (endpoint) {
    if (endpoint.includes("{model}")) {
      endpoint = endpoint.replace("{model}", targetModel);
    }
    if (endpoint.includes("{key}")) {
      endpoint = endpoint.replace("{key}", key);
    } else if (!endpoint.includes("key=")) {
      const separator = endpoint.includes("?") ? "&" : "?";
      endpoint = `${endpoint}${separator}key=${key}`;
    }
    return endpoint;
  }
  return `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${key}`;
}

/**
 * Call Google Gemini Free Tier API with automatic fallback if a configured model is retired/404.
 */
async function callGeminiApi({ prompt, apiKey, model, customUrl }) {
  const key = apiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!key) {
    throw new Error("GEMINI_API_KEY is not configured in backend/.env");
  }

  const configuredModel = model || process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const modelsToTry = [
    configuredModel,
    ...GEMINI_FALLBACK_MODELS.filter((m) => m !== configuredModel),
  ];

  const payload = {
    contents: [
      {
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 4096,
      responseMimeType: "application/json",
    },
  };

  let lastError = null;

  for (let i = 0; i < modelsToTry.length; i++) {
    const targetModel = modelsToTry[i];
    const hasMoreFallbacks = !customUrl && i < modelsToTry.length - 1;
    const attemptTimeoutMs = hasMoreFallbacks
      ? Math.min(AI_REQUEST_TIMEOUT_MS, 35000)
      : AI_REQUEST_TIMEOUT_MS;

    const generationConfig = {
      ...payload.generationConfig,
    };
    // Disable thinking budget on Gemini 2.5 models so blog generation finishes quickly
    if (targetModel.startsWith("gemini-2.5")) {
      generationConfig.thinkingConfig = { thinkingBudget: 0 };
    }

    const endpoint = resolveGeminiEndpoint(targetModel, key, customUrl);
    const startedAt = Date.now();
    let response;
    try {
      response = await fetchWithTimeout(
        endpoint,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ...payload, generationConfig }),
        },
        attemptTimeoutMs
      );
    } catch (err) {
      lastError = err;
      console.warn(`[AI Blog] Gemini (${targetModel}) failed after ${Date.now() - startedAt}ms: ${err.message}`);
      if (hasMoreFallbacks) {
        continue;
      }
      throw lastError;
    }

    console.log(`[AI Blog] Gemini (${targetModel}) responded ${response.status} in ${Date.now() - startedAt}ms`);

    if (!response.ok) {
      const errorBody = await response.text();
      let parsedMsg;
      try {
        const json = JSON.parse(errorBody);
        parsedMsg = json.error?.message || json.message;
      } catch {
        parsedMsg = errorBody;
      }
      lastError = new Error(`Gemini API error (${response.status}): ${parsedMsg}`);

      // Retry with a fallback model on 404 (retired), 429 (rate-limited), or 5xx (upstream overload)
      if (hasMoreFallbacks && (response.status === 404 || response.status === 429 || response.status >= 500)) {
        console.warn(`Gemini model "${targetModel}" failed (${response.status}), trying fallback model...`);
        continue;
      }
      throw lastError;
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error("Gemini returned an empty response. Candidate safety filters may have triggered.");
    }

    return text;
  }

  throw lastError || new Error("Gemini generation failed across all fallback models.");
}

/**
 * Call OpenAI API
 */
async function callOpenAiApi({ systemPrompt, userPrompt, apiKey, model, customUrl }) {
  const key = apiKey || process.env.OPENAI_API_KEY;
  if (!key) {
    throw new Error("OPENAI_API_KEY is not configured in backend/.env");
  }

  const targetModel = model || process.env.OPENAI_MODEL || "gpt-4o-mini";
  const endpoint = customUrl || process.env.OPENAI_API_URL || "https://api.openai.com/v1/chat/completions";

  const payload = {
    model: targetModel,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    response_format: { type: "json_object" },
    temperature: 0.7,
    max_tokens: 4096,
  };

  const response = await fetchWithTimeout(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    let parsedMsg;
    try {
      const json = JSON.parse(errorBody);
      parsedMsg = json.error?.message || json.message;
    } catch {
      parsedMsg = errorBody;
    }
    throw new Error(`OpenAI API error (${response.status}): ${parsedMsg}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error("OpenAI returned an empty response");
  }

  return text;
}

/**
 * Main generator entry point
 */
async function generateBlog({
  title,
  isLocationBlog = false,
  location = "",
  keywords = "",
  tone = "",
  provider = "auto",
}) {
  if (!title || !title.trim()) {
    throw new Error("Title or topic is required to generate a blog.");
  }

  if (isLocationBlog && (!location || !location.trim())) {
    throw new Error("Location is required when Location Blog is enabled.");
  }

  const { systemPrompt, userPrompt, fullPrompt } = buildPrompts({
    title,
    isLocationBlog,
    location,
    keywords,
    tone,
  });

  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
  const hasOpenAiKey = Boolean(process.env.OPENAI_API_KEY);

  let rawJson = null;
  let providerUsed = provider;

  if (provider === "gemini") {
    rawJson = await callGeminiApi({ prompt: fullPrompt });
    providerUsed = "Gemini";
  } else if (provider === "openai") {
    rawJson = await callOpenAiApi({ systemPrompt, userPrompt });
    providerUsed = "OpenAI";
  } else {
    // Auto mode: Try Gemini first (free tier URL), then fall back to OpenAI
    let geminiError = null;

    if (hasGeminiKey) {
      try {
        rawJson = await callGeminiApi({ prompt: fullPrompt });
        providerUsed = "Gemini";
      } catch (err) {
        geminiError = err;
        console.warn("Gemini generation failed, checking OpenAI fallback:", err.message);
      }
    }

    if (!rawJson && hasOpenAiKey) {
      try {
        rawJson = await callOpenAiApi({ systemPrompt, userPrompt });
        providerUsed = "OpenAI";
      } catch (openAiErr) {
        if (geminiError) {
          throw new Error(
            `Both AI providers failed. Gemini: ${geminiError.message} | OpenAI: ${openAiErr.message}`
          );
        }
        throw openAiErr;
      }
    }

    if (!rawJson) {
      if (geminiError) throw geminiError;
      throw new Error(
        "No AI API keys configured. Please add GEMINI_API_KEY or OPENAI_API_KEY in your backend/.env file."
      );
    }
  }

  const parsed = parseAiResponse(rawJson);

  // Normalize and sanitize parsed result
  const finalTitle = parsed.title?.trim() || title;
  const finalSlug = parsed.slug?.trim() ? slugify(parsed.slug) : slugify(finalTitle);
  let finalContent = parsed.content?.trim() || "";

  // Strip any accidental markdown fences inside the content string
  if (finalContent.startsWith("```html")) {
    finalContent = finalContent.replace(/^```html\s*/i, "").replace(/\s*```$/, "");
  } else if (finalContent.startsWith("```")) {
    finalContent = finalContent.replace(/^```\s*/, "").replace(/\s*```$/, "");
  }

  // Extract and normalize keywords, always preserving user-provided SEO meta keywords
  const userKeywords = parseKeywordList(keywords);
  const aiKeywords = parsed.keywords
    ? parseKeywordList(parsed.keywords)
    : Array.isArray(parsed.tags)
      ? parseKeywordList(parsed.tags)
      : [];
  const finalKeywords = parseKeywordList([...userKeywords, ...aiKeywords]).join(", ");

  return {
    title: finalTitle,
    slug: finalSlug,
    short_description: parsed.short_description?.trim() || "",
    keywords: finalKeywords,
    content: finalContent,
    tags: Array.isArray(parsed.tags) ? parsed.tags : [],
    reading_time: parsed.reading_time || "5 min read",
    is_location_blog: Boolean(isLocationBlog),
    location: location ? location.trim() : "",
    provider_used: providerUsed,
  };
}

module.exports = {
  generateBlog,
  buildPrompts,
  parseAiResponse,
};
