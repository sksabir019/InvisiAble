import { Router } from 'express';
import { ScanController } from '../controllers/scan.controller';
import { validateScan } from '../validators/scan.validator';

const router = Router();

router.post('/', validateScan, ScanController.scan);
router.get('/', ScanController.getAllScans);
router.get('/:scanId', ScanController.getScanById);
router.delete('/:scanId', ScanController.deleteScan);
router.get('/:scanId/export', ScanController.exportScan);

export default router;
