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

async function sendViaBrevo({ to, subject, text, fromName, fromEmail }) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return false;

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: fromName, email: fromEmail },
      to: [{ email: to }],
      subject,
      textContent: text,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Brevo error: ${errText}`);
  }
  return true;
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
  const useBrevo = Boolean(process.env.BREVO_API_KEY);
  const transporter = useBrevo ? null : createTransporter();
  if (!useBrevo && !transporter) {
    return {
      sent: 0,
      skipped: true,
      reason: 'BREVO_API_KEY or GMAIL_USER/GMAIL_APP_PASSWORD is not configured',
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
      const subject = renderTemplate(defaultSubject, vars);
      const text = renderTemplate(defaultBody, vars);
      const fromEmail = process.env.BREVO_SENDER_EMAIL || process.env.GMAIL_USER;

      if (useBrevo) {
        await sendViaBrevo({ to: emp.email, subject, text, fromName, fromEmail });
      } else {
        await transporter.sendMail({
          from: `"${fromName}" <${process.env.GMAIL_USER}>`,
          to: emp.email,
          subject,
          text,
        });
      }
      sent += 1;
    } catch (err) {
      errors.push({ email: emp.email, error: err.message });
    }
  }

  return { sent, total: employees.length, errors };
}

export async function sendTestGmail(toEmail) {
  const fromName = process.env.GMAIL_FROM_NAME || 'Axiler Poll System';
  const fromEmail = process.env.BREVO_SENDER_EMAIL || process.env.GMAIL_USER;

  if (process.env.BREVO_API_KEY) {
    await sendViaBrevo({
      to: toEmail,
      subject: 'Axiler Poll System — Email Integration Test',
      text: 'Your Brevo email integration is configured and working!',
      fromName,
      fromEmail,
    });
    return { ok: true };
  }

  const transporter = createTransporter();
  if (!transporter) {
    throw new Error('BREVO_API_KEY or GMAIL_USER/GMAIL_APP_PASSWORD is not configured');
  }

  await transporter.sendMail({
    from: `"${fromName}" <${process.env.GMAIL_USER}>`,
    to: toEmail,
    subject: 'Axiler Poll System — Gmail Integration Test',
    text: 'Your Gmail auto-message integration is configured and working!',
  });

  return { ok: true };
}
