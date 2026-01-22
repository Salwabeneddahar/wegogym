// Exercise controller: REST CRUD for movements used by admin vault and client library/workout.
// Tries database first; falls back to JSON file storage so admin edits persist when MySQL is unavailable.
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');
const { AppError } = require('../middleware/errorHandler');
const { Exercise } = require('../models');

const FALLBACK_PATH = path.join(__dirname, '..', 'uploads', 'exercises.json');

// Load offline store used when DB calls fail; keeps admin/client in sync locally.
const loadFallback = () => {
  try {
    if (!fs.existsSync(FALLBACK_PATH)) return [];
    const raw = fs.readFileSync(FALLBACK_PATH, 'utf8');
    return JSON.parse(raw || '[]');
  } catch (e) {
    return [];
  }
};

// Persist fallback store to disk (best effort, no throw).
const saveFallback = (items) => {
  try {
    const dir = path.dirname(FALLBACK_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(FALLBACK_PATH, JSON.stringify(items, null, 2));
  } catch (e) {
    // swallow; fallback persistence best-effort
  }
};

// Normalize DB or fallback rows into the shape the frontend expects.
const toDto = (row) => {
  if (!row) return null;
  const data = row.toJSON ? row.toJSON() : row;
  return {
    id: data.id,
    title: data.title || '',
    labelKey: data.label_key || '',
    category: data.category,
    difficulty: data.difficulty,
    equipmentKey: data.equipment_key,
    metValue: data.met_value,
    instructions: data.instructions || [],
    targetMuscles: data.target_muscles || [],
    commonMistakes: data.common_mistakes || [],
    imageUrl: data.image_url || '',
    mediaType: data.media_type,
    primaryMediaUrl: data.primary_media_url || data.image_url || null,
    posterUrl: data.poster_url || null,
    likeCount: data.like_count || 0,
    mediaAssets: data.media_assets || [],
    isPublic: data.is_public !== false,
    createdAt: data.createdAt || data.created_at || null,
    updatedAt: data.updatedAt || data.updated_at || null
  };
};

// Sanitize inbound payload (admin/client) and fill defaults for required fields.
// Inputs: raw body with optional id/title/labelKey/category/difficulty/equipment/media/instructions/etc.
// Output: object aligned with Sequelize columns and consistent media/instructions ordering.
const normalizeInput = (payload = {}) => {
  const now = Date.now();
  const id = payload.id || payload.exerciseId || `EX-${now}`;
  const mediaAssets = Array.isArray(payload.mediaAssets) ? payload.mediaAssets : [];
  const primaryMediaUrl = payload.primaryMediaUrl || mediaAssets[0]?.url || payload.imageUrl || payload.mediaUrl || '';
  const mediaType = payload.mediaType || mediaAssets[0]?.type || 'IMAGE';
  const instructions = Array.isArray(payload.instructions) ? payload.instructions.map((step, idx) => ({
    id: step.id || `step-${idx + 1}-${now}`,
    order: step.order || idx + 1,
    text: step.text || '',
    key: step.key || null,
    optional: !!step.optional,
    mediaUrl: step.mediaUrl || null
  })) : [];

  const targetMuscles = Array.isArray(payload.targetMuscles) ? payload.targetMuscles : (Array.isArray(payload.muscleGroups) ? payload.muscleGroups : []);
  const commonMistakes = Array.isArray(payload.commonMistakes) ? payload.commonMistakes : [];

  return {
    id,
    title: payload.title || payload.name || '',
    label_key: payload.labelKey || '',
    category: payload.category || 'full_body',
    difficulty: payload.difficulty || 'beginner',
    equipment_key: payload.equipmentKey || payload.equipment || 'vault.equipment.bodyweight',
    met_value: typeof payload.metValue === 'number' ? payload.metValue : 3.0,
    instructions,
    target_muscles: targetMuscles,
    common_mistakes: commonMistakes,
    image_url: payload.imageUrl || primaryMediaUrl || '',
    media_type: mediaType,
    primary_media_url: primaryMediaUrl || null,
    poster_url: payload.posterUrl || null,
    like_count: typeof payload.likeCount === 'number' ? payload.likeCount : 0,
    is_public: payload.isPublic !== false,
    media_assets: mediaAssets
  };
};

// GET /api/exercises (public) and /api/admin/movements (admin alias)
// Returns list from DB; falls back to local JSON if DB unavailable.
exports.list = async (req, res, next) => {
  try {
    const rows = await Exercise.findAll({ order: [['updatedAt', 'DESC']] });
    return res.json({ exercises: rows.map(toDto) });
  } catch (err) {
    // DB unavailable — use fallback file
    const items = loadFallback();
    return res.json({ exercises: items.map(toDto) });
  }
};

// GET /api/exercises/:id — fetch single movement; fails with 404 if not found.
exports.getById = async (req, res, next) => {
  try {
    const row = await Exercise.findByPk(req.params.id);
    if (!row) return next(new AppError('Exercise not found', 404));
    res.json(toDto(row));
  } catch (err) {
    next(err);
  }
};

// POST /api/exercises — create a new movement. Generates id if missing, writes DB first, then fallback.
exports.create = async (req, res, next) => {
  try {
    const payload = normalizeInput(req.body || {});
    payload.id = payload.id || uuidv4();
    try {
      const created = await Exercise.create(payload);
      return res.status(201).json({ exercise: toDto(created) });
    } catch (err) {
      const items = loadFallback();
      const idx = items.findIndex(x => x.id === payload.id);
      if (idx === -1) items.unshift(Object.assign({ createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, payload));
      else items[idx] = Object.assign(items[idx], payload, { updatedAt: new Date().toISOString() });
      saveFallback(items);
      return res.status(201).json({ exercise: toDto(items.find(x => x.id === payload.id)) });
    }
  } catch (err) {
    next(err);
  }
};

// PUT /api/exercises/:id — upsert semantics: update if exists, create if missing. Uses fallback when DB fails.
exports.update = async (req, res, next) => {
  try {
    const existing = await Exercise.findByPk(req.params.id);
    const merged = Object.assign({}, existing ? existing.toJSON() : {}, req.body || {}, { id: req.params.id });
    const payload = normalizeInput(merged);

    if (!existing) {
      try {
        const created = await Exercise.create(payload);
        return res.status(201).json({ exercise: toDto(created) });
      } catch {}
    } else {
      try {
        await existing.update(payload);
        return res.json({ exercise: toDto(existing) });
      } catch {}
    }

    // Fallback path when DB not reachable
    const items = loadFallback();
    const idx = items.findIndex(x => x.id === payload.id);
    if (idx === -1) items.push(Object.assign({ createdAt: new Date().toISOString() }, payload));
    else items[idx] = Object.assign(items[idx], payload, { updatedAt: new Date().toISOString() });
    saveFallback(items);
    return res.json({ exercise: toDto(items.find(x => x.id === payload.id)) });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/exercises/:id — delete from DB or fallback store. Always 204 on success.
exports.remove = async (req, res, next) => {
  try {
    const row = await Exercise.findByPk(req.params.id);
    if (!row) return next(new AppError('Exercise not found', 404));
    if (row) {
      await row.destroy();
    } else {
      const items = loadFallback();
      const filtered = items.filter(x => x.id !== req.params.id);
      saveFallback(filtered);
    }
    res.status(204).send();
  } catch (err) {
    // Fallback delete
    const items = loadFallback().filter(x => x.id !== req.params.id);
    saveFallback(items);
    res.status(204).send();
  }
};
