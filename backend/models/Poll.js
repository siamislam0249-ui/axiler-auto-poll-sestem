import mongoose from 'mongoose';

const optionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    votesCount: { type: Number, default: 0, min: 0 },
  },
  { _id: true }
);

const pollSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    category: { type: String, trim: true, default: 'General' },
    options: {
      type: [optionSchema],
      validate: [(val) => val.length >= 2, 'A poll must have at least 2 options'],
    },
    slug: { type: String, required: true, unique: true, trim: true, index: true },
    startsAt: { type: Date, default: () => new Date() },
    deadlineAt: { type: Date, required: true },
    status: {
      type: String,
      enum: ['draft', 'scheduled', 'published', 'closed'],
      default: 'draft',
      index: true,
    },
    resultsPublic: { type: Boolean, default: true },
    duplicateVotePolicy: {
      type: String,
      enum: ['browser', 'strict_ip', 'admin_override'],
      default: 'browser',
    },
    autoEmailOnPublish: { type: Boolean, default: false },
    autoEmailOnClose: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

pollSchema.index({ status: 1, deadlineAt: 1 });

export const Poll = mongoose.model('Poll', pollSchema);
