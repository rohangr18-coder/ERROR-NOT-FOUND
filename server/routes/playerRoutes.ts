import { Router } from 'express';
import { getPlayerHistory, getProfile, updateProfile } from '../controllers/playerController';
import { requireActivePlayer, requireAuth, requirePlayerProfile } from '../middleware/auth';

const router = Router();

router.get('/profile', requireAuth, requirePlayerProfile, getProfile);
router.put('/profile', requireAuth, requireActivePlayer, updateProfile);
router.get('/history', requireAuth, requirePlayerProfile, getPlayerHistory);

export default router;
