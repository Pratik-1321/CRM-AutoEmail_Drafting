import { Router } from 'express';
import { DRAFT_STATUSES } from '../models/EmailDraft.js';
import {
  listDrafts,
  getDraftById,
  createDraft,
  updateDraft,
  deleteDraft,
  getContactById,
  listContacts,
  updateContact,
  getTemplateById,
  listTemplates,
  getSenderSettings,
} from '../services/dataStore.js';
import { buildEmailDraft } from '../services/draftGenerator.js';
import { sendRealEmail } from '../services/emailSender.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const { status = '', contactId = '', search = '' } = req.query;
    const drafts = await listDrafts({ status, contactId, search });
    res.json({ drafts, statuses: DRAFT_STATUSES });
  } catch (err) {
    next(err);
  }
});

router.post('/preview', async (req, res, next) => {
  try {
    const { contactId, templateId, goal, tone, customContext = '' } = req.body;
    const contact = await getContactById(contactId);
    if (!contact) return res.status(404).json({ error: 'Contact not found' });

    const template = templateId ? await getTemplateById(templateId) : null;
    const sender = await getSenderSettings();

    const generated = buildEmailDraft({
      contact,
      template,
      goal,
      tone,
      sender,
      customContext,
    });

    res.json({
      preview: {
        contactId: contact._id,
        templateId: template?._id || null,
        toName: contact.name,
        toEmail: contact.email,
        company: contact.company,
        ...generated,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/generate', async (req, res, next) => {
  try {
    const {
      contactId,
      templateId,
      goal,
      tone,
      customContext = '',
      status = 'Draft',
    } = req.body;

    const contact = await getContactById(contactId);
    if (!contact) return res.status(404).json({ error: 'Contact not found' });

    let template = templateId ? await getTemplateById(templateId) : null;
    if (!template && !templateId) {
      const allTemplates = await listTemplates();
      template =
        allTemplates.find((t) => t.goal === goal) ||
        allTemplates.find((t) => t.isDefault) ||
        allTemplates[0] ||
        null;
    }

    const sender = await getSenderSettings();
    const generated = buildEmailDraft({
      contact,
      template,
      goal,
      tone,
      sender,
      customContext,
    });

    const draft = await createDraft({
      contactId: contact._id,
      templateId: template?._id || null,
      toName: contact.name,
      toEmail: contact.email,
      company: contact.company,
      goal: generated.goal,
      tone: generated.tone,
      subject: generated.subject,
      body: generated.body,
      contextNote: generated.contextNote,
      status: DRAFT_STATUSES.includes(status) ? status : 'Draft',
    });

    res.status(201).json({ draft });
  } catch (err) {
    next(err);
  }
});

router.post('/bulk-generate', async (req, res, next) => {
  try {
    const {
      contactIds = [],
      stage = '',
      templateId = '',
      goal = '',
      tone = 'Professional',
      customContext = '',
      status = 'Ready',
    } = req.body;

    let targets = [];
    if (Array.isArray(contactIds) && contactIds.length > 0) {
      const found = await Promise.all(contactIds.map((id) => getContactById(id)));
      targets = found.filter(Boolean);
    } else {
      targets = await listContacts({ stage });
    }

    if (targets.length === 0) {
      return res.status(400).json({ error: 'No matching contacts found for bulk draft.' });
    }

    let template = templateId ? await getTemplateById(templateId) : null;
    if (!template && !templateId) {
      const allTemplates = await listTemplates();
      template =
        (goal && allTemplates.find((t) => t.goal === goal)) ||
        allTemplates.find((t) => t.isDefault) ||
        allTemplates[0] ||
        null;
    }

    const sender = await getSenderSettings();
    const created = [];

    for (const contact of targets) {
      const generated = buildEmailDraft({
        contact,
        template,
        goal: goal || undefined,
        tone,
        sender,
        customContext,
      });

      const draft = await createDraft({
        contactId: contact._id,
        templateId: template?._id || null,
        toName: contact.name,
        toEmail: contact.email,
        company: contact.company,
        goal: generated.goal,
        tone: generated.tone,
        subject: generated.subject,
        body: generated.body,
        contextNote: generated.contextNote,
        status: DRAFT_STATUSES.includes(status) ? status : 'Ready',
      });
      created.push(draft);
    }

    res.status(201).json({ drafts: created, count: created.length });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { contactId, templateId, toName, toEmail, company, goal, tone, subject, body, status } =
      req.body;
    if (!toEmail?.trim() || !subject?.trim() || !body?.trim()) {
      return res.status(400).json({ error: 'Recipient email, subject, and body are required.' });
    }
    const draft = await createDraft({
      contactId: contactId || 'manual',
      templateId: templateId || null,
      toName: toName?.trim() || toEmail.trim(),
      toEmail: toEmail.trim().toLowerCase(),
      company: company?.trim() || '',
      goal: goal || 'Cold Outreach',
      tone: tone || 'Professional',
      subject: subject.trim(),
      body,
      status: DRAFT_STATUSES.includes(status) ? status : 'Draft',
    });
    res.status(201).json({ draft });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (updates.status && !DRAFT_STATUSES.includes(updates.status)) {
      return res.status(400).json({ error: 'Invalid draft status.' });
    }

    if (updates.status === 'Sent') {
      updates.sentAt = new Date().toISOString();
    }

    const draft = await updateDraft(req.params.id, updates);
    if (!draft) return res.status(404).json({ error: 'Draft not found' });

    if (updates.status === 'Sent' && draft.contactId && draft.contactId !== 'manual') {
      const contact = await getContactById(String(draft.contactId));
      if (contact) {
        const contactUpdates = { lastContactedAt: updates.sentAt };
        if (contact.stage === 'Lead') {
          contactUpdates.stage = 'Contacted';
        }
        await updateContact(contact._id, contactUpdates);
      }
    }

    res.json({ draft });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/eml', async (req, res, next) => {
  try {
    const draft = await getDraftById(req.params.id);
    if (!draft) return res.status(404).json({ error: 'Draft not found' });

    const sender = await getSenderSettings();
    const safeFilename = (draft.subject || 'email-draft')
      .replace(/[^a-z0-9-_]+/gi, '_')
      .slice(0, 48);

    const emlLines = [
      `From: ${sender.senderName || 'CRM Owner'} <${sender.senderEmail || 'owner@example.com'}>`,
      `To: ${draft.toName} <${draft.toEmail}>`,
      `Subject: ${draft.subject}`,
      `X-Unsent: 1`,
      `Content-Type: text/plain; charset=UTF-8`,
      '',
      draft.body,
    ];

    res.setHeader('Content-Type', 'message/rfc822; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}.eml"`);
    res.send(emlLines.join('\r\n'));
  } catch (err) {
    next(err);
  }
});

router.post('/send-now', async (req, res, next) => {
  try {
    const {
      contactId,
      templateId,
      toName,
      toEmail,
      company,
      goal,
      tone,
      subject,
      body,
    } = req.body;

    if (!toEmail?.trim() || !subject?.trim() || !body?.trim()) {
      return res
        .status(400)
        .json({ error: 'Recipient email, subject, and body are required.' });
    }

    const sender = await getSenderSettings();
    const delivery = await sendRealEmail({
      to: toEmail.trim().toLowerCase(),
      toName: toName?.trim() || '',
      subject: subject.trim(),
      body,
      sender,
    });

    const sentAt = new Date().toISOString();
    const draft = await createDraft({
      contactId: contactId || 'manual',
      templateId: templateId || null,
      fromEmail: delivery.from,
      toName: toName?.trim() || toEmail.trim(),
      toEmail: toEmail.trim().toLowerCase(),
      company: company?.trim() || '',
      goal: goal || 'Cold Outreach',
      tone: tone || 'Professional',
      subject: subject.trim(),
      body,
      status: 'Sent',
      messageId: delivery.messageId,
      sentAt,
    });

    if (contactId && contactId !== 'manual') {
      const contact = await getContactById(String(contactId));
      if (contact) {
        const contactUpdates = { lastContactedAt: sentAt };
        if (contact.stage === 'Lead') {
          contactUpdates.stage = 'Contacted';
        }
        await updateContact(contact._id, contactUpdates);
      }
    }

    res.status(201).json({ draft, delivery });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/send', async (req, res, next) => {
  try {
    const existing = await getDraftById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Draft not found' });

    const subject = (req.body?.subject ?? existing.subject ?? '').trim();
    const body = req.body?.body ?? existing.body ?? '';
    if (!subject || !body.trim()) {
      return res.status(400).json({ error: 'Subject and body are required to send.' });
    }

    const sender = await getSenderSettings();
    const delivery = await sendRealEmail({
      to: existing.toEmail,
      toName: existing.toName,
      subject,
      body,
      sender,
    });

    const sentAt = new Date().toISOString();
    const draft = await updateDraft(existing._id, {
      subject,
      body,
      fromEmail: delivery.from,
      messageId: delivery.messageId,
      status: 'Sent',
      sentAt,
    });

    if (existing.contactId && existing.contactId !== 'manual') {
      const contact = await getContactById(String(existing.contactId));
      if (contact) {
        const contactUpdates = { lastContactedAt: sentAt };
        if (contact.stage === 'Lead') {
          contactUpdates.stage = 'Contacted';
        }
        await updateContact(contact._id, contactUpdates);
      }
    }

    res.json({ draft, delivery });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await deleteDraft(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Draft not found' });
    res.json({ deletedId: req.params.id });
  } catch (err) {
    next(err);
  }
});

export default router;
