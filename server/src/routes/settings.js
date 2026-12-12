import { Router } from 'express';
import { getDbState } from '../config/db.js';
import {
  getCounts,
  getSenderSettings,
  updateSenderSettings,
} from '../services/dataStore.js';
import { getEmailStatus } from '../services/emailSender.js';

const router = Router();

router.get('/health', async (req, res, next) => {
  try {
    const [db, counts, settings] = await Promise.all([
      Promise.resolve(getDbState()),
      getCounts(),
      getSenderSettings(),
    ]);
    res.json({
      ok: true,
      db,
      counts,
      settings,
      emailStatus: getEmailStatus(settings),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/settings', async (req, res, next) => {
  try {
    const settings = await getSenderSettings();
    res.json({ settings, emailStatus: getEmailStatus(settings) });
  } catch (err) {
    next(err);
  }
});

router.patch('/settings', async (req, res, next) => {
  try {
    const settings = await updateSenderSettings(req.body);
    res.json({ settings, emailStatus: getEmailStatus(settings) });
  } catch (err) {
    next(err);
  }
});

export default router;
