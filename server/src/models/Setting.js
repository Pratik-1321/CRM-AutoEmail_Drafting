import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'sender_profile',
    },
    senderName: {
      type: String,
      default: 'CRM Owner',
    },
    senderEmail: {
      type: String,
      default: 'owner@example.com',
      lowercase: true,
      trim: true,
    },
    senderRole: {
      type: String,
      default: 'Owner',
    },
    senderCompany: {
      type: String,
      default: 'DraftFlow CRM',
    },
    valueProp: {
      type: String,
      default: 'automate customer outreach and cut manual email drafting time by 70%',
    },
    calendarLink: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

export const Setting = mongoose.model('Setting', settingSchema);
