import { Poll } from '../models/Poll.js';
import { Vote } from '../models/Vote.js';
import { hashIp, hashToken } from '../utils/hashHelper.js';
import { generateBrowserToken } from '../utils/tokenGenerator.js';

function getClientIp(req) {
  return req.ip || req.headers['x-forwarded-for']?.split(',')[0]?.trim() || '127.0.0.1';
}

export async function getPublicPoll(req, res, next) {
  try {
    const poll = await Poll.findOne({ slug: req.params.slug }).lean();
    if (!poll || poll.status === 'draft') {
      return res.status(404).json({ message: 'Poll not found' });
    }

    const now = new Date();
    const isExpired = now > new Date(poll.deadlineAt);
    const isClosed = poll.status === 'closed' || isExpired;
    const isNotStarted = now < new Date(poll.startsAt);

    // Check if this browser/IP has already voted
    const browserToken = req.cookies?.[`poll_token_${poll._id}`];
    const ipHash = hashIp(getClientIp(req));
    let hasVoted = false;

    if (poll.duplicateVotePolicy === 'strict_ip') {
      const existing = await Vote.exists({ pollId: poll._id, dedupeKey: `ip:${ipHash}` });
      hasVoted = Boolean(existing);
    } else if (browserToken) {
      const tokenHash = hashToken(browserToken);
      const existing = await Vote.exists({ pollId: poll._id, dedupeKey: `browser:${tokenHash}` });
      hasVoted = Boolean(existing);
    }

    res.json({
      poll: {
        _id: poll._id,
        title: poll.title,
        description: poll.description,
        category: poll.category,
        slug: poll.slug,
        startsAt: poll.startsAt,
        deadlineAt: poll.deadlineAt,
        status: isClosed ? 'closed' : poll.status,
        resultsPublic: poll.resultsPublic,
        options: poll.options.map((o) => ({ _id: o._id, text: o.text })),
      },
      hasVoted,
      isClosed,
      isNotStarted,
      serverTime: now.toISOString(),
    });
  } catch (err) {
    next(err);
  }
}

export async function submitVote(req, res, next) {
  try {
    const { optionId } = req.body;
    if (!optionId) {
      return res.status(400).json({ message: 'Option selection is required' });
    }

    const poll = await Poll.findOne({ slug: req.params.slug });
    if (!poll || poll.status !== 'published') {
      return res.status(400).json({ message: 'This poll is not open for voting' });
    }

    const now = new Date();
    if (now < poll.startsAt) {
      return res.status(400).json({ message: 'Voting has not started yet' });
    }
    if (now > poll.deadlineAt) {
      poll.status = 'closed';
      await poll.save();
      return res.status(400).json({ message: 'Voting deadline has passed' });
    }

    const optionExists = poll.options.some((o) => String(o._id) === String(optionId));
    if (!optionExists) {
      return res.status(400).json({ message: 'Invalid option selected' });
    }

    const ipHash = hashIp(getClientIp(req));
    let browserToken = req.cookies?.[`poll_token_${poll._id}`];
    if (!browserToken) {
      browserToken = generateBrowserToken();
    }
    const browserTokenHash = hashToken(browserToken);

    const dedupeKey =
      poll.duplicateVotePolicy === 'strict_ip' ? `ip:${ipHash}` : `browser:${browserTokenHash}`;

    try {
      await Vote.create({
        pollId: poll._id,
        optionId,
        ipHash,
        browserTokenHash,
        dedupeKey,
      });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ message: 'You have already voted in this poll' });
      }
      throw err;
    }

    await Poll.updateOne(
      { _id: poll._id, 'options._id': optionId },
      { $inc: { 'options.$.votesCount': 1 } }
    );

    res.cookie(`poll_token_${poll._id}`, browserToken, {
      httpOnly: true,
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({ message: 'Vote recorded successfully' });
  } catch (err) {
    next(err);
  }
}

export async function getPublicResults(req, res, next) {
  try {
    const poll = await Poll.findOne({ slug: req.params.slug }).lean();
    if (!poll || poll.status === 'draft') {
      return res.status(404).json({ message: 'Poll not found' });
    }

    if (!poll.resultsPublic) {
      return res.status(403).json({ message: 'Results for this poll are private' });
    }

    const totalVotes = poll.options.reduce((sum, o) => sum + (o.votesCount || 0), 0);
    const options = poll.options.map((o) => ({
      _id: o._id,
      text: o.text,
      votesCount: o.votesCount || 0,
      percentage: totalVotes > 0 ? Math.round(((o.votesCount || 0) / totalVotes) * 1000) / 10 : 0,
    }));

    res.json({
      poll: {
        _id: poll._id,
        title: poll.title,
        description: poll.description,
        category: poll.category,
        slug: poll.slug,
        status: new Date() > new Date(poll.deadlineAt) ? 'closed' : poll.status,
        deadlineAt: poll.deadlineAt,
        totalVotes,
        options,
      },
    });
  } catch (err) {
    next(err);
  }
}
