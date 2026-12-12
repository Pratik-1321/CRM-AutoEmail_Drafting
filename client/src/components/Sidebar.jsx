import React from 'react';
import {
  Users,
  Sparkles,
  Inbox,
  FileText,
  Settings,
  MailCheck,
  Database,
  Mail,
} from 'lucide-react';

export default function Sidebar({
  activeTab,
  onSelectTab,
  counts,
  dbState,
  emailStatus,
}) {
  const navItems = [
    { id: 'contacts', label: 'CRM Contacts', icon: Users, badge: counts.totalContacts },
    { id: 'studio', label: 'Auto-Draft Studio', icon: Sparkles },
    { id: 'drafts', label: 'Email Drafts', icon: Inbox, badge: counts.draftsPending },
    { id: 'templates', label: 'Templates', icon: FileText, badge: counts.totalTemplates },
    { id: 'settings', label: 'Sender Profile', icon: Settings },
  ];

  const isMongo = dbState?.mode === 'mongodb';
  const smtpReady = Boolean(emailStatus?.configured);

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <MailCheck size={20} />
        </div>
        <div>
          <div className="brand-title">DraftFlow CRM</div>
          <div className="brand-sub">Auto Email Draft Engine</div>
        </div>
      </div>

      <nav className="nav-list" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-btn ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => onSelectTab(item.id)}
            >
              <span className="nav-btn-left">
                <Icon size={17} />
                <span>{item.label}</span>
              </span>
              {typeof item.badge === 'number' && (
                <span className="nav-badge">{item.badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div
          className="db-pill"
          title={
            smtpReady
              ? `Sending real emails as ${emailStatus.senderEmail}`
              : `Add SMTP_PASS in server/.env to send real emails as ${emailStatus?.senderEmail || 'owner@example.com'}`
          }
        >
          <span className={`db-dot ${smtpReady ? 'mongo' : 'fallback'}`} />
          <Mail size={14} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {smtpReady ? 'SMTP Ready' : 'SMTP Needs App Pass'}
          </span>
        </div>

        <div
          className="db-pill"
          title={
            isMongo
              ? `Connected to ${dbState.uri}`
              : 'MongoDB not running locally; persisting to server/data/store.json'
          }
        >
          <span className={`db-dot ${isMongo ? 'mongo' : 'fallback'}`} />
          <Database size={14} />
          <span>{isMongo ? 'MongoDB Connected' : 'Local JSON Fallback'}</span>
        </div>
      </div>
    </aside>
  );
}
