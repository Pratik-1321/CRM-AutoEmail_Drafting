import React, { useState, useEffect } from 'react';
import {
  Search,
  Copy,
  Download,
  ExternalLink,
  Send,
  Save,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../api/client.js';

export default function DraftsView({
  drafts,
  statuses,
  statusFilter,
  onStatusFilterChange,
  search,
  onSearchChange,
  emailStatus,
  onRefresh,
  notify,
}) {
  const [selectedId, setSelectedId] = useState(drafts[0]?._id || '');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);

  const selected = drafts.find((d) => d._id === selectedId) || drafts[0] || null;

  useEffect(() => {
    if (selected) {
      setSelectedId(selected._id);
      setSubject(selected.subject || '');
      setBody(selected.body || '');
    } else {
      setSelectedId('');
      setSubject('');
      setBody('');
    }
  }, [selected?._id]);

  const handleSaveEdits = async (nextStatus) => {
    if (!selected) return;
    setSaving(true);
    try {
      await api.updateDraft(selected._id, {
        subject,
        body,
        ...(nextStatus ? { status: nextStatus } : {}),
      });
      notify(
        nextStatus === 'Sent'
          ? `Marked sent to ${selected.toName} & updated CRM contact`
          : 'Draft updated'
      );
      onRefresh();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  };

  const handleSendReal = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await api.sendDraft(selected._id, { subject, body });
      notify(`Real email sent to ${selected.toEmail} from ${res.delivery.from}!`);
      onRefresh();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (draft) => {
    try {
      await api.deleteDraft(draft._id);
      notify('Draft deleted');
      onRefresh();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleCopy = async () => {
    if (!selected) return;
    await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
    notify('Copied draft to clipboard');
  };

  const mailtoHref = selected
    ? `mailto:${encodeURIComponent(selected.toEmail)}?subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(body)}`
    : '#';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card">
        <div className="card-header">
          <div className="search-box">
            <Search size={15} />
            <input
              className="input"
              placeholder="Search drafts by recipient, company, subject..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          <div className="pill-tabs">
            {['All', ...statuses].map((st) => (
              <button
                key={st}
                type="button"
                className={`pill-tab ${statusFilter === st ? 'active' : ''}`}
                onClick={() => onStatusFilterChange(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {drafts.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <h4>No email drafts yet</h4>
            <p>
              Click <strong>Auto-Draft</strong> on any contact or use{' '}
              <strong>Bulk Auto-Draft</strong> to create personalized drafts automatically.
            </p>
          </div>
        </div>
      ) : (
        <div className="drafts-split">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Drafts Queue ({drafts.length})</h3>
            </div>
            <div className="draft-list">
              {drafts.map((draft) => (
                <button
                  key={draft._id}
                  type="button"
                  className={`draft-item ${selected?._id === draft._id ? 'active' : ''}`}
                  onClick={() => setSelectedId(draft._id)}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span className="contact-primary">{draft.toName}</span>
                    <span className={`badge badge-${draft.status}`}>{draft.status}</span>
                  </div>
                  <div className="contact-sub" style={{ marginTop: 3 }}>
                    {draft.company ? `${draft.company} · ` : ''}
                    {draft.tone} · {draft.goal}
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      fontSize: 12.5,
                      color: 'var(--text-muted)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {draft.subject}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {selected && (
            <div className="card">
              <div className="card-header">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <h3 className="card-title">{selected.toName}</h3>
                    <span className={`badge badge-${selected.status}`}>{selected.status}</span>
                  </div>
                  <div className="contact-sub">
                    From: {selected.fromEmail || emailStatus?.senderEmail || 'owner@example.com'}
                    {' · '}To: {selected.toEmail} {selected.company ? `· ${selected.company}` : ''}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleCopy}
                  >
                    <Copy size={14} />
                    Copy
                  </button>
                  <a
                    className="btn btn-secondary btn-sm"
                    href={api.getEmlDownloadUrl(selected._id)}
                  >
                    <Download size={14} />
                    .eml Draft
                  </a>
                  <a className="btn btn-secondary btn-sm" href={mailtoHref}>
                    <ExternalLink size={14} />
                    Mail App
                  </a>
                  <button
                    type="button"
                    className="btn btn-danger-ghost"
                    onClick={() => handleDelete(selected)}
                    title="Delete draft"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div
                className="card-body"
                style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
              >
                <div className="field">
                  <label>Subject</label>
                  <input
                    className="input"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>Body</label>
                  <textarea
                    className="textarea"
                    rows={12}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                  />
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontSize: 12, color: 'var(--text-soft)' }}>
                    {selected.sentAt
                      ? `Marked sent on ${new Date(selected.sentAt).toLocaleString()}`
                      : `Updated ${new Date(selected.updatedAt).toLocaleString()}`}
                  </span>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={saving}
                      onClick={() => handleSaveEdits()}
                    >
                      <Save size={15} />
                      Save Changes
                    </button>
                    {selected.status !== 'Ready' && selected.status !== 'Sent' && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={saving}
                        onClick={() => handleSaveEdits('Ready')}
                      >
                        <CheckCircle2 size={15} />
                        Mark Ready
                      </button>
                    )}
                    {selected.status !== 'Sent' && (
                      <>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={saving}
                          onClick={() => handleSaveEdits('Sent')}
                        >
                          Mark Sent
                        </button>
                        <button
                          type="button"
                          className="btn btn-success"
                          disabled={saving}
                          onClick={handleSendReal}
                        >
                          <Send size={15} />
                          {saving ? 'Sending...' : 'Send Real Email'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
