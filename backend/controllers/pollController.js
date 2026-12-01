import { z } from 'zod';
import { Poll } from '../models/Poll.js';
import { Employee } from '../models/Employee.js';
import { Vote } from '../models/Vote.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { generateSlug } from '../utils/tokenGenerator.js';
import { sendPollNotificationEmails } from '../services/gmailService.js';

const pollSchema = z.object({
  title: z.string().min(3),
  description: z.string().optional().default(''),
  category: z.string().optional().default('General'),
  options: z.array(z.string().min(1)).min(2),
  startsAt: z.string().optional(),
  deadlineAt: z.string(),
  resultsPublic: z.boolean().optional().default(true),
  duplicateVotePolicy: z.enum(['browser', 'strict_ip', 'admin_override']).optional().default('browser'),
  autoEmailOnPublish: z.boolean().optional().default(false),
  autoEmailOnClose: z.boolean().optional().default(false),
  status: z.enum(['draft', 'scheduled', 'published', 'closed']).optional(),
});

export async function getDashboardStats(req, res, next) {
  try {
    const [totalEmployees, activeEmployees, totalPolls, activePolls, totalVotes, recentLogs, polls] =
      await Promise.all([
        Employee.countDocuments(),
        Employee.countDocuments({ isActive: true }),
        Poll.countDocuments(),
        Poll.countDocuments({ status: 'published', deadlineAt: { $gt: new Date() } }),
        Vote.countDocuments(),
        ActivityLog.find().sort({ createdAt: -1 }).limit(8).lean(),
        Poll.find().sort({ createdAt: -1 }).limit(6).lean(),
      ]);

    res.json({
      stats: {
        totalEmployees,
        activeEmployees,
        totalPolls,
        activePolls,
        totalVotes,
      },
      recentLogs,
      recentPolls: polls,
    });
  } catch (err) {
    next(err);
  }
}

export async function listPolls(req, res, next) {
  try {
    const polls = await Poll.find().sort({ createdAt: -1 }).lean();
    res.json({ polls });
  } catch (err) {
    next(err);
  }
}

export async function getPoll(req, res, next) {
  try {
    const poll = await Poll.findById(req.params.id).lean();
    if (!poll) return res.status(404).json({ message: 'Poll not found' });
    res.json({ poll });
  } catch (err) {
    next(err);
  }
}

export async function createPoll(req, res, next) {
  try {
    const parsed = pollSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Invalid poll data', errors: parsed.error.issues });
    }

    const data = parsed.data;
    const poll = await Poll.create({
      title: data.title,
      description: data.description,
      category: data.category,
      options: data.options.map((text) => ({ text, votesCount: 0 })),
      slug: generateSlug(data.title),
      startsAt: data.startsAt ? new Date(data.startsAt) : new Date(),
      deadlineAt: new Date(data.deadlineAt),
      status: data.status || 'draft',
      resultsPublic: data.resultsPublic,
      duplicateVotePolicy: data.duplicateVotePolicy,
      autoEmailOnPublish: data.autoEmailOnPublish,
      autoEmailOnClose: data.autoEmailOnClose,
      createdBy: req.admin._id,
    });

    await ActivityLog.create({
      adminId: req.admin._id,
      action: 'POLL_CREATE',
      details: `Created poll "${poll.title}"`,
    });

    let emailResult = null;
    if (poll.status === 'published' && poll.autoEmailOnPublish) {
      emailResult = await sendPollNotificationEmails(poll, 'published');
    }

    res.status(201).json({ poll, emailResult });
  } catch (err) {
    next(err);
  }
}

export async function updatePoll(req, res, next) {
  try {
    const poll = await Poll.findById(req.params.id);
    if (!poll) return res.status(404).json({ message: 'Poll not found' });

    const { title, description, category, deadlineAt, startsAt, resultsPublic, duplicateVotePolicy, autoEmailOnPublish, autoEmailOnClose } =
      req.body;

    if (title !== undefined) poll.title = title;
    if (description !== undefined) poll.description = description;
    if (category !== undefined) poll.category = category;
    if (deadlineAt !== undefined) poll.deadlineAt = new Date(deadlineAt);
    if (startsAt !== undefined) poll.startsAt = new Date(startsAt);
    if (resultsPublic !== undefined) poll.resultsPublic = resultsPublic;
    if (duplicateVotePolicy !== undefined) poll.duplicateVotePolicy = duplicateVotePolicy;
    if (autoEmailOnPublish !== undefined) poll.autoEmailOnPublish = autoEmailOnPublish;
    if (autoEmailOnClose !== undefined) poll.autoEmailOnClose = autoEmailOnClose;

    await poll.save();
    res.json({ poll });
  } catch (err) {
    next(err);
  }
}

export async function publishPoll(req, res, next) {
  try {
    const poll = await Poll.findById(req.params.id);
    if (!poll) return res.status(404).json({ message: 'Poll not found' });

    poll.status = 'published';
    if (!poll.startsAt) poll.startsAt = new Date();
    await poll.save();

    await ActivityLog.create({
      adminId: req.admin._id,
      action: 'POLL_PUBLISH',
      details: `Published poll "${poll.title}"`,
    });

    let emailResult = null;
    if (poll.autoEmailOnPublish) {
      emailResult = await sendPollNotificationEmails(poll, 'published');
    }

    res.json({ poll, emailResult });
  } catch (err) {
    next(err);
  }
}

export async function closePoll(req, res, next) {
  try {
    const poll = await Poll.findById(req.params.id);
    if (!poll) return res.status(404).json({ message: 'Poll not found' });

    poll.status = 'closed';
    await poll.save();

    await ActivityLog.create({
      adminId: req.admin._id,
      action: 'POLL_CLOSE',
      details: `Closed poll "${poll.title}"`,
    });

    let emailResult = null;
    if (poll.autoEmailOnClose) {
      emailResult = await sendPollNotificationEmails(poll, 'closed');
    }

    res.json({ poll, emailResult });
  } catch (err) {
    next(err);
  }
}

export async function duplicatePoll(req, res, next) {
  try {
    const original = await Poll.findById(req.params.id).lean();
    if (!original) return res.status(404).json({ message: 'Poll not found' });

    const copy = await Poll.create({
      title: `${original.title} (Copy)`,
      description: original.description,
      category: original.category,
      options: original.options.map((o) => ({ text: o.text, votesCount: 0 })),
      slug: generateSlug(original.title),
      startsAt: new Date(),
      deadlineAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      status: 'draft',
      resultsPublic: original.resultsPublic,
      duplicateVotePolicy: original.duplicateVotePolicy,
      autoEmailOnPublish: original.autoEmailOnPublish,
      autoEmailOnClose: original.autoEmailOnClose,
      createdBy: req.admin._id,
    });

    res.status(201).json({ poll: copy });
  } catch (err) {
    next(err);
  }
}
