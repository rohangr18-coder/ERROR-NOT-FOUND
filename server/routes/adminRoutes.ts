import { Router } from 'express';
import {
  createAdminTable,
  getAdminDashboard,
  getAdminPlayers,
  updateAdminTable,
  updatePlayerStatusOrBalance,
} from '../controllers/adminController';
import { requireAdmin, requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/dashboard', getAdminDashboard);
router.get('/players', getAdminPlayers);
router.put('/players/:id/status', updatePlayerStatusOrBalance);
router.post('/tables', createAdminTable);
router.put('/tables/:id', updateAdminTable);

export default router;
