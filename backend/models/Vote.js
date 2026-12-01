import mongoose from 'mongoose';

const voteSchema = new mongoose.Schema(
  {
    pollId: { type: mongoose.Schema.Types.ObjectId, ref: 'Poll', required: true, index: true },
    optionId: { type: mongoose.Schema.Types.ObjectId, required: true },
    ipHash: { type: String, required: true },
    browserTokenHash: { type: String, default: '' },
    dedupeKey: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Atomic duplicate-vote enforcement per poll
voteSchema.index({ pollId: 1, dedupeKey: 1 }, { unique: true });

export const Vote = mongoose.model('Vote', voteSchema);
