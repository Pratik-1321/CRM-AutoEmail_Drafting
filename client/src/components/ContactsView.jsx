import React from 'react';
import {
  Search,
  Plus,
  Sparkles,
  Pencil,
  Trash2,
  Layers,
} from 'lucide-react';

export default function ContactsView({
  contacts,
  stages,
  search,
  onSearchChange,
  stageFilter,
  onStageFilterChange,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onOpenAdd,
  onOpenEdit,
  onDeleteContact,
  onStageChange,
  onAutoDraftForContact,
  onOpenBulkDraft,
}) {
  const allSelected =
    contacts.length > 0 && contacts.every((c) => selectedIds.includes(c._id));

  return (
    <div className="card">
      <div className="card-header">
        <div className="toolbar" style={{ width: '100%' }}>
          <div className="search-box">
            <Search size={15} />
            <input
              className="input"
              placeholder="Search contacts, company, role, tags..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {selectedIds.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onOpenBulkDraft}
              >
                <Layers size={15} />
                Auto-Draft ({selectedIds.length})
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onOpenBulkDraft}
            >
              <Sparkles size={15} />
              Bulk Auto-Draft
            </button>
            <button type="button" className="btn btn-primary" onClick={onOpenAdd}>
              <Plus size={15} />
              Add Contact
            </button>
          </div>
        </div>

        <div className="pill-tabs" style={{ marginTop: 4 }}>
          {['All', ...stages].map((stage) => (
            <button
              key={stage}
              type="button"
              className={`pill-tab ${stageFilter === stage ? 'active' : ''}`}
              onClick={() => onStageFilterChange(stage)}
            >
              {stage}
            </button>
          ))}
        </div>
      </div>

      <div className="table-wrap">
        {contacts.length === 0 ? (
          <div className="empty-state">
            <h4>No contacts match your filters</h4>
            <p>Try clearing your search or add a new contact to start auto-drafting.</p>
          </div>
        ) : (
          <table className="crm-table">
            <thead>
              <tr>
                <th style={{ width: 38 }}>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={onToggleSelectAll}
                    aria-label="Select all contacts"
                  />
                </th>
                <th>Contact</th>
                <th>Company & Role</th>
                <th>Stage</th>
                <th>Value</th>
                <th>Tags</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((contact) => (
                <tr key={contact._id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(contact._id)}
                      onChange={() => onToggleSelect(contact._id)}
                      aria-label={`Select ${contact.name}`}
                    />
                  </td>
                  <td>
                    <div className="contact-primary">{contact.name}</div>
                    <div className="contact-sub">{contact.email}</div>
                  </td>
                  <td>
                    <div className="contact-primary">{contact.company || '—'}</div>
                    <div className="contact-sub">{contact.role || 'No role listed'}</div>
                  </td>
                  <td>
                    <select
                      className={`badge badge-${contact.stage}`}
                      style={{ border: 'none', cursor: 'pointer' }}
                      value={contact.stage}
                      onChange={(e) => onStageChange(contact._id, e.target.value)}
                      aria-label={`Stage for ${contact.name}`}
                    >
                      {stages.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    ${Number(contact.dealValue || 0).toLocaleString()}
                  </td>
                  <td>
                    <div className="tag-list">
                      {(contact.tags || []).slice(0, 3).map((tag) => (
                        <span className="tag" key={tag}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        gap: 6,
                      }}
                    >
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onAutoDraftForContact(contact)}
                        title="Open in Auto-Draft Studio"
                      >
                        <Sparkles size={13} />
                        Auto-Draft
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => onOpenEdit(contact)}
                        title="Edit contact"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-ghost"
                        onClick={() => onDeleteContact(contact)}
                        title="Delete contact"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
