import React, { useState } from 'react';
import { X, Sparkles } from 'lucide-react';
import { api } from '../api/client.js';

export default function BulkDraftModal({
  isOpen,
  selectedIds,
  stages,
  templates,
  goals,
  tones,
  onClose,
  onCompleted,
  notify,
}) {
  const [stage, setStage] = useState('Lead');
  const [templateId, setTemplateId] = useState('');
  const [goal, setGoal] = useState('');
  const [tone, setTone] = useState('Professional');
  const [customContext, setCustomContext] = useState('');
  const [running, setRunning] = useState(false);

  if (!isOpen) return null;

  const usingSelected = selectedIds.length > 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setRunning(true);
    try {
      const payload = {
        contactIds: usingSelected ? selectedIds : [],
        stage: usingSelected ? '' : stage === 'All' ? '' : stage,
        templateId: templateId || '',
        goal: goal || '',
        tone,
        customContext,
        status: 'Ready',
      };
      const result = await api.bulkGenerateDrafts(payload);
      notify(`Automatically created ${result.count} personalized email drafts!`);
      onCompleted();
      onClose();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <h3>Bulk Auto-Generate Email Drafts</h3>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {usingSelected ? (
              <div
                style={{
                  background: 'var(--primary-soft)',
                  color: 'var(--primary)',
                  padding: '10px 12px',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                Generating personalized drafts for {selectedIds.length} selected contact(s).
              </div>
            ) : (
              <div className="field">
                <label>Target Pipeline Stage</label>
                <select
                  className="select"
                  value={stage}
                  onChange={(e) => setStage(e.target.value)}
                >
                  <option value="All">All Contacts</option>
                  {stages.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="field">
              <label>Template</label>
              <select
                className="select"
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
              >
                <option value="">Auto-match best template</option>
                {templates.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name} ({t.goal})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label>Goal</label>
                <select
                  className="select"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                >
                  <option value="">Auto (from Contact Stage)</option>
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
                  onChange={(e) => setTone(e.target.value)}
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
              <label>Shared Campaign Context (optional)</label>
              <textarea
                className="textarea"
                rows={3}
                value={customContext}
                onChange={(e) => setCustomContext(e.target.value)}
                placeholder="Leave blank to personalize each draft from that contact's individual CRM notes..."
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={running}>
              <Sparkles size={15} />
              {running ? 'Generating...' : 'Auto-Create Drafts'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
