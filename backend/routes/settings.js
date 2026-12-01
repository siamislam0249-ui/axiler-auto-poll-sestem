import { Router } from 'express';
import { getSettings, updateSettings, testGmail } from '../controllers/settingsController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/', getSettings);
router.put('/', updateSettings);
router.post('/test-gmail', testGmail);

export default router;
