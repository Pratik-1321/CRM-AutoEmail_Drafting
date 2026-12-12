import React, { useState, useEffect, useCallback } from 'react';
import { Sparkles, Plus, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from './api/client.js';
import Sidebar from './components/Sidebar.jsx';
import StatsBar from './components/StatsBar.jsx';
import ContactsView from './components/ContactsView.jsx';
import ContactModal from './components/ContactModal.jsx';
import AutoDraftStudio from './components/AutoDraftStudio.jsx';
import DraftsView from './components/DraftsView.jsx';
import TemplatesView from './components/TemplatesView.jsx';
import BulkDraftModal from './components/BulkDraftModal.jsx';
import SenderSettingsView from './components/SenderSettingsView.jsx';

const TAB_META = {
  contacts: {
    title: 'CRM Pipeline & Contacts',
    subtitle: 'Manage leads and generate personalized email drafts in one click.',
  },
  studio: {
    title: 'Auto-Draft Studio',
    subtitle: 'Automatically compose tailored outreach emails from CRM notes and templates.',
  },
  drafts: {
    title: 'Email Drafts Queue',
    subtitle: 'Review, edit, export (.eml), or mark generated drafts as sent.',
  },
  templates: {
    title: 'Smart Templates',
    subtitle: 'Reusable email frameworks with dynamic CRM merge variables.',
  },
  settings: {
    title: 'Sender Profile',
    subtitle: 'Your signature, value proposition, and calendar link for auto-drafts.',
  },
};

export default function App() {
  const [activeTab, setActiveTab] = useState('contacts');
  const [dbState, setDbState] = useState({ mode: 'loading' });
  const [counts, setCounts] = useState({
    totalContacts: 0,
    totalTemplates: 0,
    totalDrafts: 0,
    draftsPending: 0,
    draftsSent: 0,
    pipelineValue: 0,
  });
  const [settings, setSettings] = useState(null);
  const [emailStatus, setEmailStatus] = useState({ configured: false });

  // Contacts state
  const [contacts, setContacts] = useState([]);
  const [stages, setStages] = useState([
    'Lead',
    'Contacted',
    'Qualified',
    'Proposal',
    'Won',
    'Lost',
  ]);
  const [contactSearch, setContactSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('All');
  const [selectedIds, setSelectedIds] = useState([]);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);

  // Templates state
  const [templates, setTemplates] = useState([]);
  const [goals, setGoals] = useState([
    'Cold Outreach',
    'Follow-Up',
    'Demo Invite',
    'Proposal Check-in',
    'Re-engagement',
  ]);
  const [tones, setTones] = useState([
    'Professional',
    'Friendly',
    'Direct',
    'Executive',
  ]);

  // Drafts state
  const [drafts, setDrafts] = useState([]);
  const [draftStatuses, setDraftStatuses] = useState([
    'Draft',
    'Ready',
    'Sent',
    'Archived',
  ]);
  const [draftStatusFilter, setDraftStatusFilter] = useState('All');
  const [draftSearch, setDraftSearch] = useState('');

  // Studio & Bulk Draft
  const [studioContactId, setStudioContactId] = useState('');
  const [bulkOpen, setBulkOpen] = useState(false);

  // Toast
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, isError = false) => {
    setToast({ message, isError });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadHealthAndTemplates = useCallback(async () => {
    const [healthRes, tplRes] = await Promise.all([
      api.getHealth(),
      api.listTemplates(),
    ]);
    setDbState(healthRes.db);
    setCounts(healthRes.counts);
    setSettings(healthRes.settings);
    if (healthRes.emailStatus) setEmailStatus(healthRes.emailStatus);
    setTemplates(tplRes.templates || []);
    if (tplRes.goals) setGoals(tplRes.goals);
    if (tplRes.tones) setTones(tplRes.tones);
  }, []);

  const loadContacts = useCallback(async () => {
    const res = await api.listContacts({
      search: contactSearch,
      stage: stageFilter,
    });
    setContacts(res.contacts || []);
    if (res.stages) setStages(res.stages);
  }, [contactSearch, stageFilter]);

  const loadDrafts = useCallback(async () => {
    const res = await api.listDrafts({
      status: draftStatusFilter,
      search: draftSearch,
    });
    setDrafts(res.drafts || []);
    if (res.statuses) setDraftStatuses(res.statuses);
  }, [draftStatusFilter, draftSearch]);

  const refreshAll = useCallback(async () => {
    try {
      await Promise.all([
        loadHealthAndTemplates(),
        loadContacts(),
        loadDrafts(),
      ]);
    } catch (err) {
      notify(err.message, true);
    }
  }, [loadHealthAndTemplates, loadContacts, loadDrafts, notify]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleSaveContact = async (form, autoDraftAfter) => {
    try {
      if (editingContact) {
        await api.updateContact(editingContact._id, form);
        notify(`Updated ${form.name}`);
      } else {
        const res = await api.createContact(form);
        notify(`Added ${form.name}`);
        if (autoDraftAfter && res.contact?._id) {
          await api.generateDraft({
            contactId: res.contact._id,
            status: 'Ready',
          });
          notify(`Added ${form.name} & auto-created email draft!`);
          setStudioContactId(res.contact._id);
          setActiveTab('studio');
        }
      }
      setEditingContact(null);
      await refreshAll();
    } catch (err) {
      notify(err.message, true);
      throw err;
    }
  };

  const handleDeleteContact = async (contact) => {
    try {
      await api.deleteContact(contact._id);
      setSelectedIds((prev) => prev.filter((id) => id !== contact._id));
      notify(`Deleted ${contact.name}`);
      await refreshAll();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleStageChange = async (id, nextStage) => {
    try {
      await api.updateContact(id, { stage: nextStage });
      notify(`Updated stage to ${nextStage}`);
      await refreshAll();
    } catch (err) {
      notify(err.message, true);
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    const visibleIds = contacts.map((c) => c._id);
    const allChecked =
      visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    setSelectedIds(allChecked ? [] : visibleIds);
  };

  const handleAutoDraftForContact = (contact) => {
    setStudioContactId(contact._id);
    setActiveTab('studio');
  };

  const meta = TAB_META[activeTab];

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        counts={counts}
        dbState={dbState}
        emailStatus={emailStatus}
      />

      <div className="main-area">
        <header className="topbar">
          <div>
            <h1 className="topbar-title">{meta.title}</h1>
            <p className="topbar-sub">{meta.subtitle}</p>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setBulkOpen(true)}
            >
              <Sparkles size={15} />
              Bulk Auto-Draft
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingContact(null);
                setContactModalOpen(true);
              }}
            >
              <Plus size={15} />
              New Contact
            </button>
          </div>
        </header>

        <main className="workspace">
          <StatsBar counts={counts} />

          {activeTab === 'contacts' && (
            <ContactsView
              contacts={contacts}
              stages={stages}
              search={contactSearch}
              onSearchChange={setContactSearch}
              stageFilter={stageFilter}
              onStageFilterChange={setStageFilter}
              selectedIds={selectedIds}
              onToggleSelect={handleToggleSelect}
              onToggleSelectAll={handleToggleSelectAll}
              onOpenAdd={() => {
                setEditingContact(null);
                setContactModalOpen(true);
              }}
              onOpenEdit={(contact) => {
                setEditingContact(contact);
                setContactModalOpen(true);
              }}
              onDeleteContact={handleDeleteContact}
              onStageChange={handleStageChange}
              onAutoDraftForContact={handleAutoDraftForContact}
              onOpenBulkDraft={() => setBulkOpen(true)}
            />
          )}

          {activeTab === 'studio' && (
            <AutoDraftStudio
              contacts={contacts}
              templates={templates}
              goals={goals}
              tones={tones}
              initialContactId={studioContactId}
              settings={settings}
              emailStatus={emailStatus}
              onDraftSaved={refreshAll}
              notify={notify}
            />
          )}

          {activeTab === 'drafts' && (
            <DraftsView
              drafts={drafts}
              statuses={draftStatuses}
              statusFilter={draftStatusFilter}
              onStatusFilterChange={setDraftStatusFilter}
              search={draftSearch}
              onSearchChange={setDraftSearch}
              emailStatus={emailStatus}
              onRefresh={refreshAll}
              notify={notify}
            />
          )}

          {activeTab === 'templates' && (
            <TemplatesView
              templates={templates}
              goals={goals}
              tones={tones}
              onRefresh={refreshAll}
              notify={notify}
            />
          )}

          {activeTab === 'settings' && (
            <SenderSettingsView
              settings={settings}
              emailStatus={emailStatus}
              onUpdated={(nextSettings, nextEmailStatus) => {
                setSettings(nextSettings);
                if (nextEmailStatus) setEmailStatus(nextEmailStatus);
              }}
              notify={notify}
            />
          )}
        </main>
      </div>

      <ContactModal
        isOpen={contactModalOpen}
        contact={editingContact}
        stages={stages}
        onClose={() => {
          setContactModalOpen(false);
          setEditingContact(null);
        }}
        onSave={handleSaveContact}
      />

      <BulkDraftModal
        isOpen={bulkOpen}
        selectedIds={selectedIds}
        stages={stages}
        templates={templates}
        goals={goals}
        tones={tones}
        onClose={() => setBulkOpen(false)}
        onCompleted={() => {
          setSelectedIds([]);
          refreshAll();
          setActiveTab('drafts');
        }}
        notify={notify}
      />

      {toast && (
        <div className={`toast ${toast.isError ? 'error' : ''}`} role="status">
          {toast.isError ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
