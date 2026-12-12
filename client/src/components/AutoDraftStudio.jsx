import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Copy,
  Send,
  Save,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { api } from '../api/client.js';

export default function AutoDraftStudio({
  contacts,
  templates,
  goals,
  tones,
  initialContactId,
  settings,
  emailStatus,
  onDraftSaved,
  notify,
}) {
  const [contactId, setContactId] = useState(initialContactId || '');
  const [templateId, setTemplateId] = useState('');
  const [goal, setGoal] = useState('');
  const [tone, setTone] = useState('Professional');
  const [customContext, setCustomContext] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  const selectedContact = contacts.find((c) => c._id === contactId) || contacts[0] || null;

  useEffect(() => {
    if (initialContactId) {
      setContactId(initialContactId);
    } else if (!contactId && contacts.length > 0) {
      setContactId(contacts[0]._id);
    }
  }, [initialContactId, contacts, contactId]);

  const handleGeneratePreview = async (overrideParams = {}) => {
    const activeContactId = overrideParams.contactId || selectedContact?._id;
    if (!activeContactId) return;

    setGenerating(true);
    try {
      const { preview } = await api.previewDraft({
        contactId: activeContactId,
        templateId:
          overrideParams.templateId !== undefined
            ? overrideParams.templateId
            : templateId || null,
        goal: overrideParams.goal !== undefined ? overrideParams.goal : goal || undefined,
        tone: overrideParams.tone !== undefined ? overrideParams.tone : tone,
        customContext:
          overrideParams.customContext !== undefined
            ? overrideParams.customContext
            : customContext,
      });
      setSubject(preview.subject);
      setBody(preview.body);
      if (!goal && preview.goal) {
        setGoal(preview.goal);
      }
    } catch (err) {
      notify(err.message, true);
    } finally {
      setGenerating(false);
    }
  };

  // Auto-generate immediately when contact changes so it feels effortless
  useEffect(() => {
    if (selectedContact?._id) {
      handleGeneratePreview({ contactId: selectedContact._id });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedContact?._id]);

  const handleSaveDraft = async (status = 'Ready') => {
    if (!selectedContact) return;
    if (!subject.trim() || !body.trim()) {
      notify('Subject and email body cannot be empty.', true);
      return;
    }
    setSaving(true);
    try {
      const { draft } = await api.createDraft({
        contactId: selectedContact._id,
        templateId: templateId || null,
        toName: selectedContact.name,
        toEmail: selectedContact.email,
        company: selectedContact.company,
        goal: goal || 'Cold Outreach',
        tone,
        subject,
        body,
        status,
      });
      if (status === 'Sent') {
        await api.updateDraft(draft._id, { status: 'Sent' });
      }
      notify(
        status === 'Sent'
          ? `Marked sent to ${selectedContact.name}`
          : `Saved email draft for ${selectedContact.name}`
      );
      onDraftSaved();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  };

  const handleSendNow = async () => {
    if (!selectedContact) return;
    if (!subject.trim() || !body.trim()) {
      notify('Subject and email body cannot be empty.', true);
      return;
    }
    setSaving(true);
    try {
      const res = await api.sendDraftNow({
        contactId: selectedContact._id,
        templateId: templateId || null,
        toName: selectedContact.name,
        toEmail: selectedContact.email,
        company: selectedContact.company,
        goal: goal || 'Cold Outreach',
        tone,
        subject,
        body,
      });
      notify(`Email sent to ${selectedContact.email} from ${res.delivery.from}!`);
      onDraftSaved();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    const fullText = `Subject: ${subject}\n\n${body}`;
    await navigator.clipboard.writeText(fullText);
    notify('Copied subject & body to clipboard');
  };

  const mailtoHref = selectedContact
    ? `mailto:${encodeURIComponent(selectedContact.email)}?subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(body)}`
    : '#';

  if (contacts.length === 0) {
    return (
      <div className="card">
        <div className="empty-state">
          <h4>No contacts available yet</h4>
          <p>Add a contact in CRM Contacts first to automatically create email drafts.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="studio-grid">
      {/* Left Configuration Panel */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Draft Parameters</h3>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label>Recipient Contact</label>
            <select
              className="select"
              value={selectedContact?._id || ''}
              onChange={(e) => setContactId(e.target.value)}
            >
              {contacts.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} — {c.company || c.email} ({c.stage})
                </option>
              ))}
            </select>
          </div>

          {selectedContact && (
            <div
              style={{
                background: 'var(--surface-subtle)',
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: '10px 12px',
                fontSize: 12.5,
                lineHeight: 1.5,
              }}
            >
              <div>
                <strong>{selectedContact.name}</strong> ({selectedContact.role || 'Contact'})
              </div>
              <div style={{ color: 'var(--text-soft)' }}>{selectedContact.email}</div>
              {selectedContact.notes && (
                <div style={{ marginTop: 6, color: 'var(--text-muted)' }}>
                  <em>CRM Note:</em> {selectedContact.notes}
                </div>
              )}
            </div>
          )}

          <div className="field">
            <label>Template (optional)</label>
            <select
              className="select"
              value={templateId}
              onChange={(e) => {
                const nextTplId = e.target.value;
                setTemplateId(nextTplId);
                const tpl = templates.find((t) => t._id === nextTplId);
                if (tpl) {
                  setGoal(tpl.goal);
                  setTone(tpl.tone);
                  handleGeneratePreview({
                    templateId: nextTplId,
                    goal: tpl.goal,
                    tone: tpl.tone,
                  });
                } else {
                  handleGeneratePreview({ templateId: null });
                }
              }}
            >
              <option value="">Smart Auto-Template (By Goal & Stage)</option>
              {templates.map((tpl) => (
                <option key={tpl._id} value={tpl._id}>
                  {tpl.name} ({tpl.goal})
                </option>
              ))}
            </select>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label>Outreach Goal</label>
              <select
                className="select"
                value={goal}
                onChange={(e) => {
                  setGoal(e.target.value);
                  handleGeneratePreview({ goal: e.target.value });
                }}
              >
                <option value="">Auto (from Stage)</option>
                {goals.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Tone</label>
              <select
                className="select"
                value={tone}
                onChange={(e) => {
                  setTone(e.target.value);
                  handleGeneratePreview({ tone: e.target.value });
                }}
              >
                {tones.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label>Extra Context / Talking Point (optional)</label>
            <textarea
              className="textarea"
              rows={3}
              value={customContext}
              onChange={(e) => setCustomContext(e.target.value)}
              placeholder="Overrides CRM notes for this draft (e.g., Saw your recent Series B announcement)..."
            />
          </div>

          <button
            type="button"
            className="btn btn-primary"
            disabled={generating}
            onClick={() => handleGeneratePreview()}
          >
            {generating ? <RefreshCw size={15} /> : <Sparkles size={15} />}
            {generating ? 'Generating...' : 'Regenerate Personalized Draft'}
          </button>
        </div>
      </div>

      {/* Right Live Email Draft Composer */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Generated Email Draft</h3>
            <div style={{ fontSize: 12, color: 'var(--text-soft)', marginTop: 2 }}>
              From: {settings?.senderName || 'CRM Owner'} &lt;
              {emailStatus?.senderEmail || settings?.senderEmail || 'owner@example.com'}&gt;
              {' · '}To: {selectedContact?.name} &lt;{selectedContact?.email}&gt;
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopy}>
              <Copy size={14} />
              Copy
            </button>
            <a className="btn btn-secondary btn-sm" href={mailtoHref}>
              <ExternalLink size={14} />
              Open in Mail
            </a>
          </div>
        </div>

        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label>Subject Line</label>
            <input
              className="input"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Email subject..."
            />
          </div>

          <div className="field">
            <label>Email Body</label>
            <textarea
              className="textarea"
              rows={13}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Email draft body..."
            />
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              paddingTop: 6,
            }}
          >
            <span style={{ fontSize: 12, color: 'var(--text-soft)' }}>
              Edit freely before saving to your Drafts Queue.
            </span>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={saving}
                onClick={() => handleSaveDraft('Draft')}
              >
                <Save size={15} />
                Save as Draft
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={saving}
                onClick={() => handleSaveDraft('Ready')}
              >
                <Save size={15} />
                Save as Ready
              </button>
              <button
                type="button"
                className="btn btn-success"
                disabled={saving}
                onClick={handleSendNow}
                title={
                  emailStatus?.configured
                    ? `Send real email from ${emailStatus.senderEmail}`
                    : 'Requires SMTP_PASS in server/.env'
                }
              >
                <Send size={15} />
                {saving ? 'Sending...' : 'Send Real Email'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
