import React, { useState } from 'react';
import { Plus, Trash2, Save } from 'lucide-react';
import { api } from '../api/client.js';

const TEMPLATE_VARS = [
  '{{firstName}}',
  '{{name}}',
  '{{company}}',
  '{{role}}',
  '{{openingLine}}',
  '{{contextSnippet}}',
  '{{ctaLine}}',
  '{{valueProp}}',
  '{{senderName}}',
  '{{senderRole}}',
  '{{senderCompany}}',
];

const BLANK_TEMPLATE = {
  name: '',
  goal: 'Cold Outreach',
  tone: 'Professional',
  subjectTemplate: 'Quick idea for {{company}}',
  bodyTemplate:
    'Hi {{firstName}},\n\n{{openingLine}}\n\n{{contextSnippet}}\n\n{{ctaLine}}\n\nBest,\n{{senderName}}',
};

export default function TemplatesView({
  templates,
  goals,
  tones,
  onRefresh,
  notify,
}) {
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(BLANK_TEMPLATE);
  const [saving, setSaving] = useState(false);

  const startCreate = () => {
    setEditingId('new');
    setForm(BLANK_TEMPLATE);
  };

  const startEdit = (tpl) => {
    setEditingId(tpl._id);
    setForm({
      name: tpl.name,
      goal: tpl.goal,
      tone: tpl.tone,
      subjectTemplate: tpl.subjectTemplate,
      bodyTemplate: tpl.bodyTemplate,
    });
  };

  const insertVar = (token) => {
    setForm((prev) => ({
      ...prev,
      bodyTemplate: `${prev.bodyTemplate}${prev.bodyTemplate.endsWith(' ') ? '' : ' '}${token}`,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId === 'new') {
        await api.createTemplate(form);
        notify('Template created');
      } else {
        await api.updateTemplate(editingId, form);
        notify('Template updated');
      }
      setEditingId(null);
      onRefresh();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (tpl) => {
    try {
      await api.deleteTemplate(tpl._id);
      if (editingId === tpl._id) setEditingId(null);
      notify('Template deleted');
      onRefresh();
    } catch (err) {
      notify(err.message, true);
    }
  };

  return (
    <div className="studio-grid">
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Smart Email Templates</h3>
          <button type="button" className="btn btn-primary btn-sm" onClick={startCreate}>
            <Plus size={14} />
            New Template
          </button>
        </div>

        <div className="draft-list">
          {templates.map((tpl) => (
            <div
              key={tpl._id}
              className={`draft-item ${editingId === tpl._id ? 'active' : ''}`}
              onClick={() => startEdit(tpl)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && startEdit(tpl)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span className="contact-primary">{tpl.name}</span>
                <button
                  type="button"
                  className="btn btn-danger-ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(tpl);
                  }}
                  title="Delete template"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <div className="contact-sub">
                {tpl.goal} · {tpl.tone}
              </div>
              <div
                style={{
                  marginTop: 6,
                  fontSize: 12,
                  color: 'var(--text-muted)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {tpl.subjectTemplate}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            {editingId === 'new'
              ? 'Create New Template'
              : editingId
              ? 'Edit Template'
              : 'Select or Create a Template'}
          </h3>
        </div>

        {!editingId ? (
          <div className="empty-state">
            <h4>Pick a template on the left to edit</h4>
            <p>
              Templates power automatic draft personalization using dynamic CRM variables.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSave}>
            <div
              className="card-body"
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div className="field">
                <label>Template Name *</label>
                <input
                  className="input"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label>Default Goal</label>
                  <select
                    className="select"
                    value={form.goal}
                    onChange={(e) => setForm({ ...form, goal: e.target.value })}
                  >
                    {goals.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Default Tone</label>
                  <select
                    className="select"
                    value={form.tone}
                    onChange={(e) => setForm({ ...form, tone: e.target.value })}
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
                <label>Subject Template *</label>
                <input
                  className="input"
                  required
                  value={form.subjectTemplate}
                  onChange={(e) =>
                    setForm({ ...form, subjectTemplate: e.target.value })
                  }
                />
              </div>

              <div className="field">
                <label>Click a variable to append to body:</label>
                <div className="var-chips">
                  {TEMPLATE_VARS.map((v) => (
                    <button
                      type="button"
                      key={v}
                      className="var-chip"
                      onClick={() => insertVar(v)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label>Body Template *</label>
                <textarea
                  className="textarea"
                  rows={10}
                  required
                  value={form.bodyTemplate}
                  onChange={(e) => setForm({ ...form, bodyTemplate: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditingId(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  <Save size={15} />
                  {saving ? 'Saving...' : 'Save Template'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
