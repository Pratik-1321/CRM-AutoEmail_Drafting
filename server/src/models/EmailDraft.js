import mongoose from 'mongoose';
import { DRAFT_GOALS, DRAFT_TONES } from './Template.js';

export const DRAFT_STATUSES = ['Draft', 'Ready', 'Sent', 'Archived'];

const emailDraftSchema = new mongoose.Schema(
  {
    contactId: {
      type: mongoose.Schema.Types.Mixed,
      ref: 'Contact',
      required: true,
    },
    templateId: {
      type: mongoose.Schema.Types.Mixed,
      ref: 'Template',
      default: null,
    },
    fromEmail: {
      type: String,
      default: 'owner@example.com',
      trim: true,
      lowercase: true,
    },
    toName: {
      type: String,
      required: true,
      trim: true,
    },
    toEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    company: {
      type: String,
      default: '',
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
    subject: {
      type: String,
      required: true,
    },
    body: {
      type: String,
      required: true,
    },
    contextNote: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: DRAFT_STATUSES,
      default: 'Draft',
    },
    messageId: {
      type: String,
      default: null,
    },
    sentAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const EmailDraft = mongoose.model('EmailDraft', emailDraftSchema);
