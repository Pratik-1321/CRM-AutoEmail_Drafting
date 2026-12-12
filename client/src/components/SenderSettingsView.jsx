import React, { useState, useEffect } from 'react';
import { Save, CheckCircle2, AlertTriangle } from 'lucide-react';
import { api } from '../api/client.js';

export default function SenderSettingsView({
  settings,
  emailStatus,
  onUpdated,
  notify,
}) {
  const [form, setForm] = useState({
    senderName: '',
    senderEmail: 'owner@example.com',
    senderRole: '',
    senderCompany: '',
    valueProp: '',
    calendarLink: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setForm({
        senderName: settings.senderName || 'CRM Owner',
        senderEmail: settings.senderEmail || 'owner@example.com',
        senderRole: settings.senderRole || 'Owner',
        senderCompany: settings.senderCompany || 'DraftFlow CRM',
        valueProp: settings.valueProp || '',
        calendarLink: settings.calendarLink || '',
      });
    }
  }, [settings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateSettings(form);
      onUpdated(res.settings, res.emailStatus);
      notify('Owner sender profile saved — all emails and drafts will use this profile');
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  };

  const smtpReady = Boolean(emailStatus?.configured);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 740 }}>
      <div
        className="card"
        style={{
          borderColor: smtpReady ? '#a7f3d0' : '#fde68a',
          background: smtpReady ? '#ecfdf5' : '#fffbeb',
        }}
      >
        <div
          className="card-body"
          style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}
        >
          {smtpReady ? (
            <CheckCircle2 size={20} color="#059669" style={{ flexShrink: 0, marginTop: 2 }} />
          ) : (
            <AlertTriangle size={20} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
          )}
          <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>
            {smtpReady ? (
              <>
                <strong>SMTP Connected:</strong> Real emails will be sent from{' '}
                <strong>{emailStatus.senderEmail}</strong> via {emailStatus.host}:{emailStatus.port}.
              </>
            ) : (
              <>
                <strong>SMTP Password Required to Send Real Emails:</strong> All outgoing emails are
                configured to send from <strong>{emailStatus?.senderEmail || form.senderEmail}</strong>.
                Paste your 16-character Google App Password into <code>SMTP_PASS</code> inside{' '}
                <code>server/.env</code> and restart the server to enable live sending.
              </>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Owner Sender Profile & Email Signature</h3>
        </div>

        <form onSubmit={handleSubmit}>
          <div
            className="card-body"
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            <div className="form-grid-2">
              <div className="field">
                <label>Owner Name</label>
                <input
                  className="input"
                  value={form.senderName}
                  onChange={(e) => setForm({ ...form, senderName: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Owner Sender Email (All emails sent from here)</label>
                <input
                  className="input"
                  type="email"
                  required
                  value={form.senderEmail}
                  onChange={(e) => setForm({ ...form, senderEmail: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label>Your Title / Role</label>
                <input
                  className="input"
                  value={form.senderRole}
                  onChange={(e) => setForm({ ...form, senderRole: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Your Company</label>
                <input
                  className="input"
                  value={form.senderCompany}
                  onChange={(e) =>
                    setForm({ ...form, senderCompany: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="field">
              <label>Booking / Calendar Link</label>
              <input
                className="input"
                value={form.calendarLink}
                onChange={(e) =>
                  setForm({ ...form, calendarLink: e.target.value })
                }
              />
            </div>

            <div className="field">
              <label>Core Value Proposition (injected into {'{{valueProp}}'})</label>
              <textarea
                className="textarea"
                rows={3}
                value={form.valueProp}
                onChange={(e) => setForm({ ...form, valueProp: e.target.value })}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={15} />
                {saving ? 'Saving...' : 'Save Owner Profile'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
