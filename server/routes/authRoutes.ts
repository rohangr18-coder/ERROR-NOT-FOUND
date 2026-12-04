import { Router } from 'express';
import { getMe, loginPlayer, registerPlayer } from '../controllers/authController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.post('/register', requireAuth, registerPlayer);
router.post('/login', requireAuth, loginPlayer);
router.get('/me', requireAuth, getMe);

export default router;
