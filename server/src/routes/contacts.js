import { Router } from 'express';
import { PIPELINE_STAGES } from '../models/Contact.js';
import {
  listContacts,
  getContactById,
  createContact,
  updateContact,
  deleteContact,
} from '../services/dataStore.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const { search = '', stage = '' } = req.query;
    const contacts = await listContacts({ search, stage });
    res.json({ contacts, stages: PIPELINE_STAGES });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const contact = await getContactById(req.params.id);
    if (!contact) return res.status(404).json({ error: 'Contact not found' });
    res.json({ contact });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, email, company, role, phone, stage, tags, notes, dealValue } = req.body;
    if (!name?.trim() || !email?.trim()) {
      return res.status(400).json({ error: 'Name and email are required.' });
    }
    const parsedTags = Array.isArray(tags)
      ? tags
      : typeof tags === 'string'
      ? tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    const contact = await createContact({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      company: company?.trim() || '',
      role: role?.trim() || '',
      phone: phone?.trim() || '',
      stage: PIPELINE_STAGES.includes(stage) ? stage : 'Lead',
      tags: parsedTags,
      notes: notes || '',
      dealValue: Number(dealValue) || 0,
    });
    res.status(201).json({ contact });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (typeof updates.tags === 'string') {
      updates.tags = updates.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
    }
    if (updates.stage && !PIPELINE_STAGES.includes(updates.stage)) {
      return res.status(400).json({ error: 'Invalid pipeline stage.' });
    }
    const contact = await updateContact(req.params.id, updates);
    if (!contact) return res.status(404).json({ error: 'Contact not found' });
    res.json({ contact });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await deleteContact(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Contact not found' });
    res.json({ deletedId: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
