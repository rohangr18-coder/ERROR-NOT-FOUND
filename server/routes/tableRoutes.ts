import { Router } from 'express';
import { joinTable, leaveTable, listTables } from '../controllers/tableController';
import { requireActivePlayer, requireAuth } from '../middleware/auth';

const router = Router();

router.get('/', listTables);
router.post('/join', requireAuth, requireActivePlayer, joinTable);
router.post('/leave', requireAuth, requireActivePlayer, leaveTable);

export default router;
