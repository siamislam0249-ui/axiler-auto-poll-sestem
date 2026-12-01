import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    organizationName: { type: String, default: 'Axiler' },
    logoUrl: { type: String, default: '' },
    theme: { type: String, enum: ['light', 'dark'], default: 'light' },
    defaultDurationHours: { type: Number, default: 24, min: 1 },
    timezone: { type: String, default: 'UTC' },
    resultsPublicDefault: { type: Boolean, default: true },
    duplicateVotePolicyDefault: {
      type: String,
      enum: ['browser', 'strict_ip', 'admin_override'],
      default: 'browser',
    },
    gmailAutoSendEnabled: { type: Boolean, default: false },
    gmailSubjectTemplate: {
      type: String,
      default: 'New Poll: {{title}} — Cast Your Vote',
    },
    gmailBodyTemplate: {
      type: String,
      default:
        'Hello {{name}},\n\nA new poll "{{title}}" is now open.\nDeadline: {{deadline}}\n\nVote here: {{link}}\n\nThank you,\n{{organization}}',
    },
  },
  { timestamps: true }
);

export const Settings = mongoose.model('Settings', settingsSchema);
