import mongoose from 'mongoose';

export const PIPELINE_STAGES = [
  'Lead',
  'Contacted',
  'Qualified',
  'Proposal',
  'Won',
  'Lost',
];

const contactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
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
    role: {
      type: String,
      default: '',
      trim: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    stage: {
      type: String,
      enum: PIPELINE_STAGES,
      default: 'Lead',
    },
    tags: {
      type: [String],
      default: [],
    },
    notes: {
      type: String,
      default: '',
    },
    dealValue: {
      type: Number,
      default: 0,
    },
    lastContactedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

contactSchema.index({ name: 'text', email: 'text', company: 'text', role: 'text' });

export const Contact = mongoose.model('Contact', contactSchema);
