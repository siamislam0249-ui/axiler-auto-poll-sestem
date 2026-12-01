import { Settings } from '../models/Settings.js';
import { sendTestGmail } from '../services/gmailService.js';

export async function getSettings(req, res, next) {
  try {
    let settings = await Settings.findOne().lean();
    if (!settings) {
      settings = await Settings.create({});
    }
    res.json({ settings });
  } catch (err) {
    next(err);
  }
}

export async function updateSettings(req, res, next) {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
    }

    const allowedFields = [
      'organizationName',
      'logoUrl',
      'theme',
      'defaultDurationHours',
      'timezone',
      'resultsPublicDefault',
      'duplicateVotePolicyDefault',
      'gmailAutoSendEnabled',
      'gmailSubjectTemplate',
      'gmailBodyTemplate',
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        settings[field] = req.body[field];
      }
    }

    await settings.save();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
}

export async function testGmail(req, res, next) {
  try {
    const { toEmail } = req.body;
    if (!toEmail) {
      return res.status(400).json({ message: 'Recipient email is required' });
    }
    await sendTestGmail(toEmail);
    res.json({ message: `Test email sent to ${toEmail}` });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to send test email' });
  }
}
