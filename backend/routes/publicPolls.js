import { Router } from 'express';
import { getPublicPoll, submitVote, getPublicResults } from '../controllers/voteController.js';
import { voteLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.get('/:slug', getPublicPoll);
router.post('/:slug/vote', voteLimiter, submitVote);
router.get('/:slug/results', getPublicResults);

export default router;
