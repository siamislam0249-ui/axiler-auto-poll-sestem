import nodemailer from 'nodemailer';
import { Employee } from '../models/Employee.js';
import { Settings } from '../models/Settings.js';

function createTransporter() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user,
      pass,
    },
  });
}

function renderTemplate(template, vars) {
  return String(template || '')
    .replace(/\{\{name\}\}/g, vars.name || 'Team Member')
    .replace(/\{\{title\}\}/g, vars.title || '')
    .replace(/\{\{deadline\}\}/g, vars.deadline || '')
    .replace(/\{\{link\}\}/g, vars.link || '')
    .replace(/\{\{organization\}\}/g, vars.organization || 'Axiler');
}

export async function sendPollNotificationEmails(poll, eventType = 'published') {
  const transporter = createTransporter();
  if (!transporter) {
    return {
      sent: 0,
      skipped: true,
      reason: 'GMAIL_USER or GMAIL_APP_PASSWORD is not configured in .env',
    };
  }

  const settings = (await Settings.findOne()) || {};
  const employees = await Employee.find({ isActive: true, email: { $ne: '' } }).lean();
  if (employees.length === 0) {
    return { sent: 0, skipped: true, reason: 'No active employees with email addresses' };
  }

  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').split(',')[0].trim();
  const pollLink = `${frontendUrl}/vote/${poll.slug}`;
  const deadlineStr = new Date(poll.deadlineAt).toLocaleString();
  const orgName = settings.organizationName || 'Axiler';
  const fromName = process.env.GMAIL_FROM_NAME || `${orgName} Poll System`;

  const defaultSubject =
    eventType === 'closed'
      ? `Poll Closed: {{title}} — View Results`
      : settings.gmailSubjectTemplate || `New Poll: {{title}} — Cast Your Vote`;

  const defaultBody =
    eventType === 'closed'
      ? `Hello {{name}},\n\nThe poll "{{title}}" has closed.\nView aggregate results here: ${frontendUrl}/results/${poll.slug}\n\nThank you,\n{{organization}}`
      : settings.gmailBodyTemplate ||
        `Hello {{name}},\n\nA new poll "{{title}}" is now open.\nDeadline: {{deadline}}\n\nVote here: {{link}}\n\nThank you,\n{{organization}}`;

  let sent = 0;
  const errors = [];

  for (const emp of employees) {
    const vars = {
      name: emp.name,
      title: poll.title,
      deadline: deadlineStr,
      link: pollLink,
      organization: orgName,
    };

    try {
      await transporter.sendMail({
        from: `"${fromName}" <${process.env.GMAIL_USER}>`,
        to: emp.email,
        subject: renderTemplate(defaultSubject, vars),
        text: renderTemplate(defaultBody, vars),
      });
      sent += 1;
    } catch (err) {
      errors.push({ email: emp.email, error: err.message });
    }
  }

  return { sent, total: employees.length, errors };
}

export async function sendTestGmail(toEmail) {
  const transporter = createTransporter();
  if (!transporter) {
    throw new Error('GMAIL_USER or GMAIL_APP_PASSWORD is not configured in backend .env');
  }

  const fromName = process.env.GMAIL_FROM_NAME || 'Axiler Poll System';
  await transporter.sendMail({
    from: `"${fromName}" <${process.env.GMAIL_USER}>`,
    to: toEmail,
    subject: 'Axiler Poll System — Gmail Integration Test',
    text: 'Your Gmail auto-message integration is configured and working!',
  });

  return { ok: true };
}
