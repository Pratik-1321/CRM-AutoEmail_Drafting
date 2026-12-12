import React, { useState, useEffect } from 'react';
import { X, Sparkles } from 'lucide-react';

const EMPTY_FORM = {
  name: '',
  email: '',
  company: '',
  role: '',
  phone: '',
  stage: 'Lead',
  dealValue: 0,
  tags: '',
  notes: '',
};

export default function ContactModal({
  isOpen,
  contact,
  stages,
  onClose,
  onSave,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (contact) {
      setForm({
        name: contact.name || '',
        email: contact.email || '',
        company: contact.company || '',
        role: contact.role || '',
        phone: contact.phone || '',
        stage: contact.stage || 'Lead',
        dealValue: contact.dealValue || 0,
        tags: Array.isArray(contact.tags) ? contact.tags.join(', ') : '',
        notes: contact.notes || '',
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [contact, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e, autoDraftAfter = false) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form, autoDraftAfter);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <h3>{contact ? 'Edit CRM Contact' : 'Add New CRM Contact'}</h3>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={(e) => handleSubmit(e, false)}>
          <div className="modal-body">
            <div className="form-grid-2">
              <div className="field">
                <label>Full Name *</label>
                <input
                  className="input"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Elena Vance"
                />
              </div>
              <div className="field">
                <label>Email Address *</label>
                <input
                  className="input"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="elena@northstarlabs.io"
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label>Company</label>
                <input
                  className="input"
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  placeholder="Northstar Labs"
                />
              </div>
              <div className="field">
                <label>Role / Title</label>
                <input
                  className="input"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  placeholder="VP of Revenue Operations"
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label>Pipeline Stage</label>
                <select
                  className="select"
                  value={form.stage}
                  onChange={(e) => setForm({ ...form, stage: e.target.value })}
                >
                  {stages.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Estimated Deal Value ($)</label>
                <input
                  className="input"
                  type="number"
                  min="0"
                  value={form.dealValue}
                  onChange={(e) => setForm({ ...form, dealValue: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label>Phone</label>
                <input
                  className="input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+1 (415) 555-0142"
                />
              </div>
              <div className="field">
                <label>Tags (comma separated)</label>
                <input
                  className="input"
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                  placeholder="SaaS, Enterprise, Q2"
                />
              </div>
            </div>

            <div className="field">
              <label>CRM Notes (used automatically when drafting emails)</label>
              <textarea
                className="textarea"
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="E.g., Looking to automate SDR follow-ups before Q2..."
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            {!contact && (
              <button
                type="button"
                className="btn btn-secondary"
                disabled={saving}
                onClick={(e) => handleSubmit(e, true)}
              >
                <Sparkles size={15} />
                Save & Auto-Draft
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : contact ? 'Save Changes' : 'Create Contact'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
