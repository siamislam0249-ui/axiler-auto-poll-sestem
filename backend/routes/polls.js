import { Router } from 'express';
import {
  getDashboardStats,
  listPolls,
  getPoll,
  createPoll,
  updatePoll,
  publishPoll,
  closePoll,
  duplicatePoll,
} from '../controllers/pollController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/dashboard/stats', getDashboardStats);
router.get('/', listPolls);
router.post('/', createPoll);
router.get('/:id', getPoll);
router.put('/:id', updatePoll);
router.post('/:id/publish', publishPoll);
router.post('/:id/close', closePoll);
router.post('/:id/duplicate', duplicatePoll);

export default router;
