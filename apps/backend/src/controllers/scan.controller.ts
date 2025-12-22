import { Request, Response, NextFunction } from 'express';
import { ScanService } from '../services/scan.service';

const scanService = new ScanService();

export class ScanController {
  static async scan(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { url } = req.body;

      if (!url) {
        res.status(400).json({ error: 'URL is required' });
        return;
      }

      const result = await scanService.runScan({ url });

      res.json(result);
    } catch (err) {
      next(err);
    }
  }

  static async getAllScans(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const scans = scanService.getAllScans();
      res.json(scans);
    } catch (err) {
      next(err);
    }
  }

  static async getScanById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { scanId } = req.params;
      const scan = scanService.getScanById(scanId);
      
      if (!scan) {
        res.status(404).json({ error: 'Scan not found' });
        return;
      }
      
      res.json(scan);
    } catch (err) {
      next(err);
    }
  }

  static async deleteScan(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { scanId } = req.params;
      const deleted = scanService.deleteScan(scanId);
      
      if (!deleted) {
        res.status(404).json({ error: 'Scan not found' });
        return;
      }
      
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }

  static async exportScan(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { scanId } = req.params;
      const format = (req.query.format as string)?.toLowerCase() || 'json';
      const scan = scanService.getScanById(scanId);

      if (!scan) {
        res.status(404).json({ error: 'Scan not found' });
        return;
      }

      switch (format) {
        case 'json': {
          const payload = JSON.stringify(scan, null, 2);
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Content-Disposition', `attachment; filename="scan-${scan.id}.json"`);
          res.send(payload);
          break;
        }
        default: {
          res.status(400).json({ error: `Unsupported export format: ${format}` });
        }
      }
    } catch (err) {
      next(err);
    }
  }
}
