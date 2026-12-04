import { Router } from 'express';
import {
  actionBlackjack,
  getGameHistory,
  playDiceDuel,
  playHighCard,
  startBlackjack,
} from '../controllers/gameController';
import { requireActivePlayer, requireAuth, requirePlayerProfile } from '../middleware/auth';

const router = Router();

router.post('/blackjack/start', requireAuth, requireActivePlayer, startBlackjack);
router.post('/blackjack/action', requireAuth, requireActivePlayer, actionBlackjack);
router.post('/dice-duel/play', requireAuth, requireActivePlayer, playDiceDuel);
router.post('/high-card/play', requireAuth, requireActivePlayer, playHighCard);
router.get('/history', requireAuth, requirePlayerProfile, getGameHistory);

export default router;
