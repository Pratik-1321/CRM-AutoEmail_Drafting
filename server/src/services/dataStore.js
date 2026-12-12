import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { getDbState } from '../config/db.js';
import { Contact } from '../models/Contact.js';
import { Template } from '../models/Template.js';
import { EmailDraft } from '../models/EmailDraft.js';
import { Setting } from '../models/Setting.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const EMPTY_STORE = {
  contacts: [],
  templates: [],
  drafts: [],
  settings: {
    senderName: 'CRM Owner',
    senderEmail: 'owner@example.com',
    senderRole: 'Owner',
    senderCompany: 'DraftFlow CRM',
    valueProp: 'automate customer outreach and cut manual email drafting time by 70%',
    calendarLink: 'https://cal.com/owner/15min',
  },
};

function createId() {
  return crypto.randomBytes(12).toString('hex');
}

function normalizeDoc(doc) {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  plain._id = String(plain._id);
  return plain;
}

async function readJsonStore() {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      templates: Array.isArray(parsed.templates) ? parsed.templates : [],
      drafts: Array.isArray(parsed.drafts) ? parsed.drafts : [],
      settings: { ...EMPTY_STORE.settings, ...(parsed.settings || {}) },
    };
  } catch (err) {
    if (err.code === 'ENOENT') {
      await writeJsonStore(EMPTY_STORE);
      return structuredClone(EMPTY_STORE);
    }
    throw err;
  }
}

async function writeJsonStore(data) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function isMongoActive() {
  return getDbState().mode === 'mongodb';
}

function matchesSearch(item, query, fields) {
  if (!query) return true;
  const needle = query.toLowerCase();
  return fields.some((field) => {
    const val = item[field];
    if (Array.isArray(val)) {
      return val.some((v) => String(v).toLowerCase().includes(needle));
    }
    return String(val || '').toLowerCase().includes(needle);
  });
}

// ---------------- Contacts ----------------

export async function listContacts({ search = '', stage = '' } = {}) {
  if (isMongoActive()) {
    const filter = {};
    if (stage && stage !== 'All') {
      filter.stage = stage;
    }
    if (search.trim()) {
      const rx = new RegExp(search.trim(), 'i');
      filter.$or = [
        { name: rx },
        { email: rx },
        { company: rx },
        { role: rx },
        { tags: rx },
      ];
    }
    const docs = await Contact.find(filter).sort({ updatedAt: -1 });
    return docs.map(normalizeDoc);
  }

  const store = await readJsonStore();
  return store.contacts
    .filter((c) => (!stage || stage === 'All' ? true : c.stage === stage))
    .filter((c) => matchesSearch(c, search.trim(), ['name', 'email', 'company', 'role', 'tags']))
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

export async function getContactById(id) {
  if (isMongoActive()) {
    const doc = await Contact.findById(id);
    return normalizeDoc(doc);
  }
  const store = await readJsonStore();
  return store.contacts.find((c) => c._id === id) || null;
}

export async function createContact(payload) {
  if (isMongoActive()) {
    const doc = await Contact.create(payload);
    return normalizeDoc(doc);
  }
  const store = await readJsonStore();
  const now = new Date().toISOString();
  const record = {
    _id: createId(),
    name: payload.name?.trim() || '',
    email: payload.email?.trim().toLowerCase() || '',
    company: payload.company?.trim() || '',
    role: payload.role?.trim() || '',
    phone: payload.phone?.trim() || '',
    stage: payload.stage || 'Lead',
    tags: Array.isArray(payload.tags) ? payload.tags : [],
    notes: payload.notes || '',
    dealValue: Number(payload.dealValue) || 0,
    lastContactedAt: payload.lastContactedAt || null,
    createdAt: now,
    updatedAt: now,
  };
  store.contacts.unshift(record);
  await writeJsonStore(store);
  return record;
}

export async function updateContact(id, updates) {
  if (isMongoActive()) {
    const doc = await Contact.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });
    return normalizeDoc(doc);
  }
  const store = await readJsonStore();
  const idx = store.contacts.findIndex((c) => c._id === id);
  if (idx === -1) return null;
  store.contacts[idx] = {
    ...store.contacts[idx],
    ...updates,
    _id: id,
    updatedAt: new Date().toISOString(),
  };
  await writeJsonStore(store);
  return store.contacts[idx];
}

export async function deleteContact(id) {
  if (isMongoActive()) {
    const doc = await Contact.findByIdAndDelete(id);
    if (doc) {
      await EmailDraft.deleteMany({ contactId: id });
    }
    return normalizeDoc(doc);
  }
  const store = await readJsonStore();
  const existing = store.contacts.find((c) => c._id === id);
  if (!existing) return null;
  store.contacts = store.contacts.filter((c) => c._id !== id);
  store.drafts = store.drafts.filter((d) => d.contactId !== id);
  await writeJsonStore(store);
  return existing;
}

// ---------------- Templates ----------------

export async function listTemplates() {
  if (isMongoActive()) {
    const docs = await Template.find().sort({ isDefault: -1, updatedAt: -1 });
    return docs.map(normalizeDoc);
  }
  const store = await readJsonStore();
  return [...store.templates].sort(
    (a, b) => Number(b.isDefault) - Number(a.isDefault) || new Date(b.updatedAt) - new Date(a.updatedAt)
  );
}

export async function getTemplateById(id) {
  if (isMongoActive()) {
    const doc = await Template.findById(id);
    return normalizeDoc(doc);
  }
  const store = await readJsonStore();
  return store.templates.find((t) => t._id === id) || null;
}

export async function createTemplate(payload) {
  if (isMongoActive()) {
    const doc = await Template.create(payload);
    return normalizeDoc(doc);
  }
  const store = await readJsonStore();
  const now = new Date().toISOString();
  const record = {
    _id: createId(),
    name: payload.name?.trim() || 'Untitled Template',
    goal: payload.goal || 'Cold Outreach',
    tone: payload.tone || 'Professional',
    subjectTemplate: payload.subjectTemplate || '',
    bodyTemplate: payload.bodyTemplate || '',
    isDefault: Boolean(payload.isDefault),
    createdAt: now,
    updatedAt: now,
  };
  store.templates.unshift(record);
  await writeJsonStore(store);
  return record;
}

export async function updateTemplate(id, updates) {
  if (isMongoActive()) {
    const doc = await Template.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });
    return normalizeDoc(doc);
  }
  const store = await readJsonStore();
  const idx = store.templates.findIndex((t) => t._id === id);
  if (idx === -1) return null;
  store.templates[idx] = {
    ...store.templates[idx],
    ...updates,
    _id: id,
    updatedAt: new Date().toISOString(),
  };
  await writeJsonStore(store);
  return store.templates[idx];
}

export async function deleteTemplate(id) {
  if (isMongoActive()) {
    const doc = await Template.findByIdAndDelete(id);
    return normalizeDoc(doc);
  }
  const store = await readJsonStore();
  const existing = store.templates.find((t) => t._id === id);
  if (!existing) return null;
  store.templates = store.templates.filter((t) => t._id !== id);
  await writeJsonStore(store);
  return existing;
}

// ---------------- Email Drafts ----------------

export async function listDrafts({ status = '', contactId = '', search = '' } = {}) {
  if (isMongoActive()) {
    const filter = {};
    if (status && status !== 'All') filter.status = status;
    if (contactId) filter.contactId = contactId;
    if (search.trim()) {
      const rx = new RegExp(search.trim(), 'i');
      filter.$or = [
        { toName: rx },
        { toEmail: rx },
        { company: rx },
        { subject: rx },
        { body: rx },
      ];
    }
    const docs = await EmailDraft.find(filter).sort({ updatedAt: -1 });
    return docs.map(normalizeDoc);
  }
  const store = await readJsonStore();
  return store.drafts
    .filter((d) => (!status || status === 'All' ? true : d.status === status))
    .filter((d) => (!contactId ? true : d.contactId === contactId))
    .filter((d) =>
      matchesSearch(d, search.trim(), ['toName', 'toEmail', 'company', 'subject', 'body'])
    )
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

export async function getDraftById(id) {
  if (isMongoActive()) {
    const doc = await EmailDraft.findById(id);
    return normalizeDoc(doc);
  }
  const store = await readJsonStore();
  return store.drafts.find((d) => d._id === id) || null;
}

export async function createDraft(payload) {
  if (isMongoActive()) {
    const doc = await EmailDraft.create(payload);
    return normalizeDoc(doc);
  }
  const store = await readJsonStore();
  const now = new Date().toISOString();
  const record = {
    _id: createId(),
    contactId: payload.contactId,
    templateId: payload.templateId || null,
    fromEmail: payload.fromEmail || 'owner@example.com',
    toName: payload.toName,
    toEmail: payload.toEmail,
    company: payload.company || '',
    goal: payload.goal || 'Cold Outreach',
    tone: payload.tone || 'Professional',
    subject: payload.subject,
    body: payload.body,
    contextNote: payload.contextNote || '',
    status: payload.status || 'Draft',
    messageId: payload.messageId || null,
    sentAt: payload.sentAt || null,
    createdAt: now,
    updatedAt: now,
  };
  store.drafts.unshift(record);
  await writeJsonStore(store);
  return record;
}

export async function updateDraft(id, updates) {
  if (isMongoActive()) {
    const doc = await EmailDraft.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });
    return normalizeDoc(doc);
  }
  const store = await readJsonStore();
  const idx = store.drafts.findIndex((d) => d._id === id);
  if (idx === -1) return null;
  store.drafts[idx] = {
    ...store.drafts[idx],
    ...updates,
    _id: id,
    updatedAt: new Date().toISOString(),
  };
  await writeJsonStore(store);
  return store.drafts[idx];
}

export async function deleteDraft(id) {
  if (isMongoActive()) {
    const doc = await EmailDraft.findByIdAndDelete(id);
    return normalizeDoc(doc);
  }
  const store = await readJsonStore();
  const existing = store.drafts.find((d) => d._id === id);
  if (!existing) return null;
  store.drafts = store.drafts.filter((d) => d._id !== id);
  await writeJsonStore(store);
  return existing;
}

// ---------------- Settings & Stats ----------------

export async function getSenderSettings() {
  if (isMongoActive()) {
    let doc = await Setting.findOne({ key: 'sender_profile' });
    if (!doc) {
      doc = await Setting.create({
        key: 'sender_profile',
        ...EMPTY_STORE.settings,
      });
    }
    const normalized = normalizeDoc(doc);
    return {
      senderName: normalized.senderName || EMPTY_STORE.settings.senderName,
      senderEmail:
        process.env.SENDER_EMAIL ||
        normalized.senderEmail ||
        EMPTY_STORE.settings.senderEmail,
      senderRole: normalized.senderRole || EMPTY_STORE.settings.senderRole,
      senderCompany: normalized.senderCompany || EMPTY_STORE.settings.senderCompany,
      valueProp: normalized.valueProp || EMPTY_STORE.settings.valueProp,
      calendarLink: normalized.calendarLink || '',
    };
  }
  const store = await readJsonStore();
  return {
    ...EMPTY_STORE.settings,
    ...store.settings,
    senderEmail:
      process.env.SENDER_EMAIL ||
      store.settings?.senderEmail ||
      EMPTY_STORE.settings.senderEmail,
  };
}

export async function updateSenderSettings(updates) {
  if (isMongoActive()) {
    const doc = await Setting.findOneAndUpdate(
      { key: 'sender_profile' },
      { $set: updates },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    return getSenderSettings();
  }
  const store = await readJsonStore();
  store.settings = {
    ...store.settings,
    ...updates,
  };
  await writeJsonStore(store);
  return getSenderSettings();
}

export async function getCounts() {
  const [contacts, templates, drafts] = await Promise.all([
    listContacts(),
    listTemplates(),
    listDrafts(),
  ]);
  return {
    totalContacts: contacts.length,
    totalTemplates: templates.length,
    totalDrafts: drafts.length,
    draftsPending: drafts.filter((d) => d.status === 'Draft' || d.status === 'Ready').length,
    draftsSent: drafts.filter((d) => d.status === 'Sent').length,
    pipelineValue: contacts
      .filter((c) => c.stage !== 'Lost')
      .reduce((sum, c) => sum + (Number(c.dealValue) || 0), 0),
  };
}
