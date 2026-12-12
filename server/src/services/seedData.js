import {
  listContacts,
  listTemplates,
  listDrafts,
  createContact,
  createTemplate,
  createDraft,
  getSenderSettings,
} from './dataStore.js';
import { buildEmailDraft } from './draftGenerator.js';

const STARTER_CONTACTS = [
  {
    name: 'Elena Vance',
    email: 'elena.vance@northstarlabs.io',
    company: 'Northstar Labs',
    role: 'VP of Revenue Operations',
    phone: '+1 (415) 555-0142',
    stage: 'Qualified',
    tags: ['SaaS', 'High Priority', 'RevOps'],
    dealValue: 18000,
    notes: 'Looking to streamline outbound follow-ups across a 12-person SDR team before Q2.',
  },
  {
    name: 'Marcus Chen',
    email: 'mchen@veridiancloud.com',
    company: 'Veridian Cloud',
    role: 'Head of Partnerships',
    phone: '+1 (212) 555-0198',
    stage: 'Lead',
    tags: ['Enterprise', 'Channel'],
    dealValue: 24500,
    notes: 'Met at SaaStr mixer; interested in automated partner onboarding email sequences.',
  },
  {
    name: 'Priya Patel',
    email: 'priya@lumenhealth.co',
    company: 'Lumen Health',
    role: 'Director of Growth',
    phone: '+1 (646) 555-0174',
    stage: 'Proposal',
    tags: ['Healthcare', 'Inbound'],
    dealValue: 12000,
    notes: 'Reviewed pricing deck last Thursday; waiting on legal sign-off for pilot.',
  },
  {
    name: 'David Kowalski',
    email: 'dkowalski@foundryworks.dev',
    company: 'FoundryWorks',
    role: 'CTO',
    phone: '+1 (512) 555-0115',
    stage: 'Contacted',
    tags: ['DevTools', 'Technical'],
    dealValue: 9500,
    notes: 'Prefers concise technical bullets and async demo video over long calls.',
  },
  {
    name: 'Sofia Alvarez',
    email: 'sofia@brightpath.edu',
    company: 'BrightPath Learning',
    role: 'Operations Lead',
    phone: '+1 (312) 555-0161',
    stage: 'Won',
    tags: ['EdTech', 'Expansion'],
    dealValue: 15000,
    notes: 'Signed annual starter plan; schedule 30-day check-in for additional seats.',
  },
];

const STARTER_TEMPLATES = [
  {
    name: 'Warm Value-First Intro',
    goal: 'Cold Outreach',
    tone: 'Professional',
    isDefault: true,
    subjectTemplate: 'Quick idea for {{company}}’s outreach workflow',
    bodyTemplate:
      'Hi {{firstName}},\n\n{{openingLine}}\n\nAs {{role}} at {{company}}, I thought this might be relevant: at {{senderCompany}}, we help teams {{valueProp}}.\n\n{{contextSnippet}}\n\n{{ctaLine}}\n\nBest regards,\n{{senderName}}\n{{senderRole}}, {{senderCompany}}',
  },
  {
    name: 'Friendly Pipeline Follow-Up',
    goal: 'Follow-Up',
    tone: 'Friendly',
    isDefault: false,
    subjectTemplate: 'Following up on our {{company}} conversation',
    bodyTemplate:
      'Hey {{firstName}},\n\n{{openingLine}}\n\nI wanted to circle back on {{company}} and share a quick recap tailored to your work as {{role}}.\n\n{{contextSnippet}}\n\n{{ctaLine}}\n\nCheers,\n{{senderName}}',
  },
  {
    name: '15-Min Demo Invitation',
    goal: 'Demo Invite',
    tone: 'Direct',
    isDefault: false,
    subjectTemplate: '15-min walkthrough for {{firstName}} + {{company}}?',
    bodyTemplate:
      'Hi {{firstName}},\n\n{{openingLine}}\n\nI put together a quick 15-minute walkthrough showing how {{company}} can {{valueProp}}.\n\n{{contextSnippet}}\n\n{{ctaLine}}\n\nBest,\n{{senderName}}\n{{senderRole}}',
  },
  {
    name: 'Proposal Check-In',
    goal: 'Proposal Check-in',
    tone: 'Executive',
    isDefault: false,
    subjectTemplate: 'Next steps on the {{company}} proposal',
    bodyTemplate:
      'Hello {{firstName}},\n\n{{openingLine}}\n\nChecking in on the proposal we shared for {{company}}. Happy to answer any questions around rollout timeline, onboarding, or scope.\n\n{{contextSnippet}}\n\n{{ctaLine}}\n\nSincerely,\n{{senderName}}\n{{senderRole}}, {{senderCompany}}',
  },
];

export async function ensureSeedData() {
  const [contacts, templates, drafts, settings] = await Promise.all([
    listContacts(),
    listTemplates(),
    listDrafts(),
    getSenderSettings(),
  ]);

  let seededContacts = contacts;
  let seededTemplates = templates;

  if (templates.length === 0) {
    seededTemplates = [];
    for (const tpl of STARTER_TEMPLATES) {
      seededTemplates.push(await createTemplate(tpl));
    }
    console.log(`[Seed] Created ${seededTemplates.length} starter templates.`);
  }

  if (contacts.length === 0) {
    seededContacts = [];
    for (const contact of STARTER_CONTACTS) {
      seededContacts.push(await createContact(contact));
    }
    console.log(`[Seed] Created ${seededContacts.length} starter contacts.`);
  }

  if (drafts.length === 0 && seededContacts.length > 0) {
    const firstContact = seededContacts[0];
    const defaultTpl = seededTemplates[0] || null;
    const generated = buildEmailDraft({
      contact: firstContact,
      template: defaultTpl,
      goal: defaultTpl?.goal || 'Follow-Up',
      tone: defaultTpl?.tone || 'Professional',
      sender: settings,
      customContext: '',
    });
    await createDraft({
      contactId: firstContact._id,
      templateId: defaultTpl?._id || null,
      toName: firstContact.name,
      toEmail: firstContact.email,
      company: firstContact.company,
      goal: generated.goal,
      tone: generated.tone,
      subject: generated.subject,
      body: generated.body,
      contextNote: generated.contextNote,
      status: 'Ready',
    });
    console.log('[Seed] Created 1 initial email draft.');
  }
}
