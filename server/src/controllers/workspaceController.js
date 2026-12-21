import Board from "../models/Board.js";
import Card from "../models/Card.js";
import Workspace, { VIEW_SETTINGS } from "../models/Workspace.js";

function roleOf(workspace, userId) {
  if (workspace.owner.equals(userId)) return "owner";
  return workspace.isAdmin(userId) ? "admin" : "member";
}

function cleanName(value) {
  if (typeof value !== "string") return null;
  const name = value.trim();
  return name.length >= 1 && name.length <= 100 ? name : null;
}

function canView(level, { isSelf = false, inWorkspace = false } = {}) {
  if (isSelf) return true;
  if (level === "anyone") return true;
  if (level === "workspace") return Boolean(inWorkspace);
  return false;
}

function memberDisplayName(user, viewerId, inWorkspace = true) {
  if (!user) return "Member";
  const isSelf = viewerId && user._id?.equals?.(viewerId);
  const vis = user.visibility || {};

  if (canView(vis.fullName || "anyone", { isSelf, inWorkspace }) && user.name) {
    return user.name;
  }
  if (canView(vis.publicName || "anyone", { isSelf, inWorkspace }) && user.profile?.publicName) {
    return user.profile.publicName;
  }
  return "Member";
}

const NAME_ERROR = { message: "Workspace name must be 1 to 100 characters" };

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildThinkingConfig(model) {
  if (model.startsWith("gemini-2.5")) {
    return { thinkingBudget: 0 };
  }
  return { thinkingLevel: "low" };
}

function chunkCards(cards, size = 15) {
  const chunks = [];
  for (let i = 0; i < cards.length; i += size) {
    chunks.push(cards.slice(i, i + size));
  }
  return chunks;
}

function safeFallbackCards(cards) {
  return cards.map((c) => ({
    name: c.name,
    dueDate: c.dueDate,
    description:
      c.description === "No description"
        ? "No description"
        : c.description.split(/(?<=[.!?])\s+/)[0].slice(0, 120),
    suggestion: "Review progress and next steps.",
  }));
}

async function callGeminiSummary(model, systemText, userText, timeoutMs = 15000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          "x-goog-api-key": process.env.GEMINI_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemText }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: userText }],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 2048,
            responseMimeType: "application/json",
            thinkingConfig: buildThinkingConfig(model),
          },
        }),
      }
    );
  } finally {
    clearTimeout(timeout);
  }
}

async function summarizeBoardChunk(workspaceName, boardName, cards, systemText, models) {
  const userText = JSON.stringify({
    workspace: workspaceName,
    boardName,
    cards,
  });

  const attempts = [
    { model: models[0], timeoutMs: 14000, delayMs: 0 },
    { model: models[1] || models[0], timeoutMs: 14000, delayMs: 250 },
    { model: models[1] || models[0], timeoutMs: 16000, delayMs: 600 },
  ];

  for (let i = 0; i < attempts.length; i++) {
    const { model, timeoutMs, delayMs } = attempts[i];
    if (delayMs > 0) await sleep(delayMs);

    try {
      const geminiRes = await callGeminiSummary(model, systemText, userText, timeoutMs);

      if (geminiRes.ok) {
        const geminiData = await geminiRes.json();
        const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "{}";
        const parsed = JSON.parse(rawText);
        if (Array.isArray(parsed.cards) && parsed.cards.length > 0) {
          return parsed.cards;
        }
      } else {
        console.warn(`[gemini] chunk (${boardName}) ${model} returned ${geminiRes.status}`);
        // Don't retry auth/bad-request errors
        if (geminiRes.status === 400 || geminiRes.status === 401 || geminiRes.status === 403) {
          break;
        }
      }
    } catch (err) {
      console.warn(`[gemini] chunk (${boardName}) ${model} failed: ${err.name} ${err.message}`);
    }
  }

  return safeFallbackCards(cards);
}

async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function runWorker() {
    while (nextIndex < items.length) {
      const idx = nextIndex++;
      results[idx] = await worker(items[idx], idx);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => runWorker());
  await Promise.all(workers);
  return results;
}

export async function createWorkspace(req, res) {
  const name = cleanName(req.body?.name);
  if (!name) return res.status(400).json(NAME_ERROR);

  const workspace = await Workspace.create({
    name,
    owner: req.user._id,
    members: [{ user: req.user._id }],
  });
  res.status(201).json({ id: workspace._id, name: workspace.name, role: "owner" });
}

export async function listWorkspaces(req, res) {
  const workspaces = await Workspace.find({ "members.user": req.user._id }).sort({ createdAt: -1 });
  res.json(
    workspaces.map((w) => ({ id: w._id, name: w.name, role: roleOf(w, req.user._id) }))
  );
}

export async function getWorkspace(req, res) {
  const { workspace } = req;
  const role = roleOf(workspace, req.user._id);
  const view = role === "member" ? workspace.findMember(req.user._id).view : null;

  const boards = await Board.find({ workspace: workspace._id })
    .sort({ position: 1 })
    .select("title position");

  await workspace.populate(
    "members.user",
    "name profile.publicName profile.avatarUrl profile.headerColor visibility"
  );
  const heldCards = await Card.find({ workspace: workspace._id, "assignees.0": { $exists: true } })
    .sort({ position: 1 })
    .select("title assignees");
  const cardsOf = (userId) =>
    heldCards
      .filter((c) => c.assignees.some((a) => a.equals(userId)))
      .map((c) => ({ id: c._id, title: c.title }));
  const members = workspace.members
    .filter((m) => m.user)
    .map((m) => {
      const held = cardsOf(m.user._id);
      const isSelf = req.user._id && m.user._id?.equals?.(req.user._id);
      const vis = m.user.visibility || {};
      const showAvatar = canView(vis.avatar || "anyone", { isSelf, inWorkspace: true });

      return {
        id: m.user._id,
        name: memberDisplayName(m.user, req.user._id, true),
        avatarUrl: showAvatar ? m.user.profile?.avatarUrl || "" : "",
        headerColor: showAvatar ? m.user.profile?.headerColor || "#0c66e4" : "#0c66e4",
        role: roleOf(workspace, m.user._id),
        cardCount: held.length,
        cards: held,
      };
    });

  res.json({ id: workspace._id, name: workspace.name, role, view, members, boards });
}

export async function renameWorkspace(req, res) {
  const name = cleanName(req.body?.name);
  if (!name) return res.status(400).json(NAME_ERROR);

  req.workspace.name = name;
  await req.workspace.save();
  res.json({ id: req.workspace._id, name });
}

export async function setViewSetting(req, res) {
  if (req.workspace.isAdmin(req.user._id)) {
    return res.status(403).json({ message: "Admins always see everything" });
  }
  const view = req.body?.view;
  if (!VIEW_SETTINGS.includes(view)) {
    return res.status(400).json({ message: "View must be 'all' or 'assigned'" });
  }

  req.workspace.findMember(req.user._id).view = view;
  await req.workspace.save();
  res.json({ view });
}

export async function summarizeWorkspace(req, res) {
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ message: "Gemini API key is not configured on the server." });
  }

  const { workspace } = req;
  const role = roleOf(workspace, req.user._id);
  const view = role === "member" ? workspace.findMember(req.user._id)?.view : "all";

  const boards = await Board.find({ workspace: workspace._id })
    .sort({ position: 1 })
    .select("title")
    .lean();

  if (boards.length === 0) {
    return res.json({ boards: [], summary: "This workspace does not have any boards yet." });
  }

  const cardFilter = { workspace: workspace._id };
  if (role === "member" && view === "assigned") {
    cardFilter.assignees = req.user._id;
  }

  const cards = await Card.find(cardFilter)
    .sort({ position: 1 })
    .select("title description board position dueDate")
    .lean();

  const workspaceData = boards.map((board) => {
    const boardCards = cards
      .filter((c) => c.board?.toString() === board._id.toString())
      .map((c) => ({
        name: c.title,
        dueDate: c.dueDate ? new Date(c.dueDate).toISOString().slice(0, 10) : "No due date",
        description: c.description?.trim() ? c.description.trim().slice(0, 400) : "No description",
      }));

    return {
      boardName: board.title,
      cards: boardCards,
    };
  });

  const nonEmptyBoards = workspaceData.filter((b) => b.cards.length > 0);
  if (nonEmptyBoards.length === 0) {
    return res.json({ boards: workspaceData, summary: "No cards found in this workspace yet." });
  }

  const systemText = [
    "You are a concise Kanban assistant. Given one board's cards, return valid JSON with this exact schema:",
    '{ "cards": [ { "name": "string", "dueDate": "string", "description": "string", "suggestion": "string" } ] }',
    "Rules:",
    "- Keep name and dueDate accurate to the input.",
    "- If dueDate is missing, use 'No due date'. If description is missing, use 'No description'.",
    "- Summarize each card's description clearly in 1 concise sentence (max 20 words) without cutting off mid-word.",
    "- For 'suggestion', write a practical, specific next step (max 12 words).",
    "- Keep the exact order of cards.",
  ].join("\n");

  const primaryModel = (process.env.GEMINI_API_MODEL || "gemini-3.8-flash").trim();
  const fallbackModel = "gemini-3.5-flash-lite";
  const models = primaryModel === fallbackModel ? [primaryModel] : [primaryModel, fallbackModel];

  // Build chunks across all non-empty boards (max 15 cards per Gemini request)
  const jobs = [];
  for (const board of nonEmptyBoards) {
    const cardBatches = chunkCards(board.cards, 15);
    for (const batch of cardBatches) {
      jobs.push({ boardName: board.boardName, cards: batch });
    }
  }

  const start = Date.now();
  const chunkResults = await runWithConcurrency(jobs, 3, (job) =>
    summarizeBoardChunk(workspace.name, job.boardName, job.cards, systemText, models)
  );
  console.log(
    `[gemini] summarized ${nonEmptyBoards.length} boards / ${cards.length} cards in ${jobs.length} chunk(s) (${Date.now() - start}ms)`
  );

  // Reassemble cards back into their original board order
  const boardMap = new Map(nonEmptyBoards.map((b) => [b.boardName, []]));
  jobs.forEach((job, i) => {
    boardMap.get(job.boardName)?.push(...chunkResults[i]);
  });

  const structuredBoards = nonEmptyBoards.map((b) => ({
    boardName: b.boardName,
    cards: boardMap.get(b.boardName) || [],
  }));

  const plainTextSummary = structuredBoards
    .map((b) => {
      if (!b.cards || b.cards.length === 0) return `${b.boardName} :\n(No cards)`;
      const lines = b.cards
        .map((c) => `${c.name}, ${c.dueDate}, ${c.description}, ${c.suggestion}`)
        .join("\n");
      return `${b.boardName} :\n${lines}`;
    })
    .join("\n\n");

  return res.json({
    boards: structuredBoards,
    summary: plainTextSummary,
  });
}