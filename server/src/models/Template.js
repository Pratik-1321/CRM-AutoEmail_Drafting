import mongoose from 'mongoose';

export const DRAFT_TONES = ['Professional', 'Friendly', 'Direct', 'Executive'];
export const DRAFT_GOALS = [
  'Cold Outreach',
  'Follow-Up',
  'Demo Invite',
  'Proposal Check-in',
  'Re-engagement',
];

const templateSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    goal: {
      type: String,
      enum: DRAFT_GOALS,
      default: 'Cold Outreach',
    },
    tone: {
      type: String,
      enum: DRAFT_TONES,
      default: 'Professional',
    },
    subjectTemplate: {
      type: String,
      required: true,
    },
    bodyTemplate: {
      type: String,
      required: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

export const Template = mongoose.model('Template', templateSchema);
