import { Router } from 'express';
import { DRAFT_GOALS, DRAFT_TONES } from '../models/Template.js';
import {
  listTemplates,
  createTemplate,
  updateTemplate,
  deleteTemplate,
} from '../services/dataStore.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const templates = await listTemplates();
    res.json({ templates, goals: DRAFT_GOALS, tones: DRAFT_TONES });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, goal, tone, subjectTemplate, bodyTemplate, isDefault } = req.body;
    if (!name?.trim() || !subjectTemplate?.trim() || !bodyTemplate?.trim()) {
      return res
        .status(400)
        .json({ error: 'Template name, subject, and body are required.' });
    }
    const template = await createTemplate({
      name: name.trim(),
      goal: DRAFT_GOALS.includes(goal) ? goal : 'Cold Outreach',
      tone: DRAFT_TONES.includes(tone) ? tone : 'Professional',
      subjectTemplate,
      bodyTemplate,
      isDefault: Boolean(isDefault),
    });
    res.status(201).json({ template });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const template = await updateTemplate(req.params.id, req.body);
    if (!template) return res.status(404).json({ error: 'Template not found' });
    res.json({ template });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await deleteTemplate(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Template not found' });
    res.json({ deletedId: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
