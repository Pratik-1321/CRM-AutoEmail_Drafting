const TONE_OPENERS = {
  Professional: {
    'Cold Outreach': 'I have been following {{company}}’s recent growth and wanted to introduce myself.',
    'Follow-Up': 'Hope your week is going smoothly. Following up on our previous touchpoint.',
    'Demo Invite': 'I wanted to share a tailored product walkthrough built around {{company}}’s workflow.',
    'Proposal Check-in': 'Thank you again for reviewing our proposal for {{company}}.',
    'Re-engagement': 'It has been a little while since we last connected regarding {{company}}.',
  },
  Friendly: {
    'Cold Outreach': 'Hope you are having a great week! Big fan of what the team is building at {{company}}.',
    'Follow-Up': 'Just popping back into your inbox with a quick note!',
    'Demo Invite': 'Would love to show you a quick 15-minute peek at how this works for {{company}}.',
    'Proposal Check-in': 'Hope things are going well on your end! Wanted to check in on our proposal.',
    'Re-engagement': 'Long time no talk — hope everything at {{company}} is going great!',
  },
  Direct: {
    'Cold Outreach': 'Reaching out briefly because we help {{role}} leaders streamline outreach at scale.',
    'Follow-Up': 'Circling back on my last note — worth a quick 2-minute look?',
    'Demo Invite': 'Keeping this brief: I can show {{company}} a live setup in under 15 minutes.',
    'Proposal Check-in': 'Touching base on next steps so we can hit your target timeline.',
    'Re-engagement': 'Quick check-in to see if automating email drafts is back on {{company}}’s radar.',
  },
  Executive: {
    'Cold Outreach': 'Given your leadership at {{company}}, I wanted to share a concise perspective on outbound efficiency.',
    'Follow-Up': 'Following up briefly so your team has everything needed to evaluate next steps.',
    'Demo Invite': 'Happy to arrange an executive briefing tailored to {{company}}’s revenue goals.',
    'Proposal Check-in': 'Checking in to see if any commercial or implementation details need clarification.',
    'Re-engagement': 'Reconnecting briefly as teams finalize priorities for the upcoming quarter.',
  },
};

const TONE_CTAS = {
  Professional: 'Are you open to a brief 15-minute call this week? You can also grab a time here: {{calendarLink}}.',
  Friendly: 'Let me know if you’d like to chat for 15 minutes — feel free to pick any slot here: {{calendarLink}}!',
  Direct: 'Open to a 15-min slot on Thursday? Book directly here: {{calendarLink}}.',
  Executive: 'If helpful, we can schedule a 15-minute alignment call here: {{calendarLink}}.',
};

const STAGE_GOALS = {
  Lead: 'Cold Outreach',
  Contacted: 'Follow-Up',
  Qualified: 'Demo Invite',
  Proposal: 'Proposal Check-in',
  Won: 'Follow-Up',
  Lost: 'Re-engagement',
};

export function inferGoalFromStage(stage) {
  return STAGE_GOALS[stage] || 'Cold Outreach';
}

function interpolate(text, vars) {
  if (!text) return '';
  return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
    const val = vars[key];
    return val !== undefined && val !== null && String(val).trim() !== ''
      ? String(val)
      : '';
  });
}

function cleanBlankLines(text) {
  return text
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildEmailDraft({
  contact,
  template = null,
  goal,
  tone,
  sender = {},
  customContext = '',
}) {
  const resolvedGoal = goal || template?.goal || inferGoalFromStage(contact.stage);
  const resolvedTone = tone || template?.tone || 'Professional';

  const firstName = (contact.name || 'there').trim().split(/\s+/)[0] || 'there';
  const company = contact.company?.trim() || 'your team';
  const role = contact.role?.trim() || 'team lead';
  const senderName = sender.senderName?.trim() || 'CRM Owner';
  const senderRole = sender.senderRole?.trim() || 'Owner';
  const senderCompany = sender.senderCompany?.trim() || 'DraftFlow CRM';
  const valueProp =
    sender.valueProp?.trim() ||
    'automate customer outreach and save hours every week';
  const calendarLink = sender.calendarLink?.trim() || 'https://cal.com/demo/15min';

  const baseVars = {
    name: contact.name || firstName,
    firstName,
    email: contact.email || '',
    company,
    role,
    stage: contact.stage || 'Lead',
    senderName,
    senderRole,
    senderCompany,
    valueProp,
    calendarLink,
  };

  const openerRaw =
    TONE_OPENERS[resolvedTone]?.[resolvedGoal] ||
    TONE_OPENERS.Professional['Cold Outreach'];
  const ctaRaw = TONE_CTAS[resolvedTone] || TONE_CTAS.Professional;

  const noteSource = customContext.trim() || contact.notes?.trim() || '';
  const contextSnippet = noteSource
    ? `Specifically regarding ${noteSource.replace(/\.$/, '')}, we can tailor the setup around your exact workflow.`
    : '';

  const vars = {
    ...baseVars,
    openingLine: interpolate(openerRaw, baseVars),
    ctaLine: interpolate(ctaRaw, baseVars),
    contextSnippet,
  };

  const fallbackSubject =
    resolvedGoal === 'Proposal Check-in'
      ? 'Next steps for {{company}}'
      : resolvedGoal === 'Demo Invite'
      ? 'Quick 15-min walkthrough for {{company}}'
      : resolvedGoal === 'Follow-Up'
      ? 'Following up — {{company}}'
      : resolvedGoal === 'Re-engagement'
      ? 'Checking back in with {{company}}'
      : 'Quick idea for {{firstName}} at {{company}}';

  const fallbackBody =
    'Hi {{firstName}},\n\n{{openingLine}}\n\nWorking with {{role}} teams like yours at {{company}}, we help {{valueProp}}.\n\n{{contextSnippet}}\n\n{{ctaLine}}\n\nBest,\n{{senderName}}\n{{senderRole}}, {{senderCompany}}';

  const subject = cleanBlankLines(
    interpolate(template?.subjectTemplate || fallbackSubject, vars)
  );
  const body = cleanBlankLines(
    interpolate(template?.bodyTemplate || fallbackBody, vars)
  );

  return {
    goal: resolvedGoal,
    tone: resolvedTone,
    subject,
    body,
    contextNote: noteSource,
  };
}
