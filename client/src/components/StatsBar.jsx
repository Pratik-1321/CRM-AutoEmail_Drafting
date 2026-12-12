import React from 'react';
import { Users, DollarSign, FileEdit, Send } from 'lucide-react';

export default function StatsBar({ counts }) {
  const formatCurrency = (val) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const cards = [
    {
      label: 'Total Contacts',
      value: counts.totalContacts ?? 0,
      icon: Users,
    },
    {
      label: 'Active Pipeline',
      value: formatCurrency(counts.pipelineValue),
      icon: DollarSign,
    },
    {
      label: 'Drafts Ready',
      value: counts.draftsPending ?? 0,
      icon: FileEdit,
    },
    {
      label: 'Emails Sent',
      value: counts.draftsSent ?? 0,
      icon: Send,
    },
  ];

  return (
    <section className="stats-grid" aria-label="CRM overview metrics">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div className="stat-card" key={card.label}>
            <div>
              <div className="stat-label">{card.label}</div>
              <div className="stat-value">{card.value}</div>
            </div>
            <div className="stat-icon">
              <Icon size={19} />
            </div>
          </div>
        );
      })}
    </section>
  );
}
