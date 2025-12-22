import { Router } from 'express';
import { SettingsController } from '../controllers/settings.controller';

const router = Router();

router.post('/ai', SettingsController.updateAISettings);
router.get('/ai', SettingsController.getAISettings);

export default router;
