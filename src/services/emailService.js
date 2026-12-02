let nodemailer;

try {
  nodemailer = require('nodemailer');
} catch (error) {
  nodemailer = null;
}

class EmailService {
  constructor({ transporter = null, fromAddress = null, toAddress = null, replyToAddress = null } = {}) {
    this.transporter = transporter ?? this.createTransporter();
    this.fromAddress = fromAddress || process.env.EMAIL_FROM || 'contato@ferroealma.com.br';
    this.toAddress = toAddress || process.env.EMAIL_TO || 'contato@ferroealma.com.br';
    this.replyToAddress = replyToAddress || process.env.EMAIL_REPLY_TO || this.fromAddress;
  }

  createTransporter() {
    const {
      SMTP_HOST,
      SMTP_PORT,
      SMTP_SECURE,
      SMTP_USER,
      SMTP_PASS,
      SMTP_REQUIRE_TLS
    } = process.env;

    if (!nodemailer || !SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
      return null;
    }

    return nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT || 587),
      secure: SMTP_SECURE === 'true',
      requireTLS: SMTP_REQUIRE_TLS !== 'false',
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS
      }
    });
  }

  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  buildHtml({ name, phone, email, city, channel, message }) {
    return `
      <div style="font-family: Arial, sans-serif; color: #1C1A17; line-height: 1.6;">
        <h2 style="color: #B8955A; margin-bottom: 12px;">Novo interesse de revendedor</h2>
        <p><strong>Nome:</strong> ${this.escapeHtml(name)}</p>
        <p><strong>WhatsApp:</strong> ${this.escapeHtml(phone)}</p>
        <p><strong>E-mail:</strong> ${this.escapeHtml(email)}</p>
        <p><strong>Cidade:</strong> ${this.escapeHtml(city)}</p>
        <p><strong>Canal:</strong> ${this.escapeHtml(channel)}</p>
        <p><strong>Mensagem:</strong> ${this.escapeHtml(message) || '—'}</p>
      </div>
    `;
  }

  buildContactHtml({ name, email, phone, subject, message }) {
    return `
      <div style="font-family: Arial, sans-serif; color: #1C1A17; line-height: 1.6;">
        <h2 style="color: #B8955A; margin-bottom: 12px;">Nova mensagem de contato — Ferro & Alma</h2>
        <p><strong>Nome:</strong> ${this.escapeHtml(name)}</p>
        <p><strong>E-mail:</strong> ${this.escapeHtml(email)}</p>
        <p><strong>WhatsApp / Telefone:</strong> ${this.escapeHtml(phone) || 'Não informado'}</p>
        <p><strong>Assunto:</strong> ${this.escapeHtml(subject) || 'Contato pelo site'}</p>
        <p><strong>Mensagem:</strong></p>
        <div style="background: #F5F2EC; padding: 12px 16px; border-left: 3px solid #B8955A; white-space: pre-wrap;">${this.escapeHtml(message)}</div>
      </div>
    `;
  }

  async sendResellerInterestEmail({ name, phone, email, city, channel, message }) {
    if (!this.transporter) {
      console.warn('SMTP não configurado. O e-mail não foi enviado.');
      return { ok: false, skipped: true, reason: 'SMTP not configured' };
    }

    const result = await this.transporter.sendMail({
      from: this.fromAddress,
      to: this.toAddress,
      replyTo: this.replyToAddress === this.fromAddress ? email : this.replyToAddress,
      subject: `Novo interesse de revendedor - ${name}`,
      text: [
        `Novo interesse de revendedor`,
        `Nome: ${name}`,
        `WhatsApp: ${phone}`,
        `E-mail: ${email}`,
        `Cidade: ${city}`,
        `Canal: ${channel}`,
        `Mensagem: ${message || '—'}`
      ].join('\n'),
      html: this.buildHtml({ name, phone, email, city, channel, message })
    });

    return { ok: true, messageId: result.messageId };
  }

  async sendContactEmail({ name, email, phone, subject, message }) {
    if (!this.transporter) {
      console.warn('SMTP não configurado. O e-mail de contato não foi enviado.');
      return { ok: false, skipped: true, reason: 'SMTP not configured' };
    }

    const emailSubject = subject ? `[Contato Site] ${subject} - ${name}` : `[Contato Site] Mensagem de ${name}`;

    const result = await this.transporter.sendMail({
      from: this.fromAddress,
      to: this.toAddress,
      replyTo: email,
      subject: emailSubject,
      text: [
        `Nova mensagem de contato — Ferro & Alma`,
        `Nome: ${name}`,
        `E-mail: ${email}`,
        `WhatsApp / Telefone: ${phone || 'Não informado'}`,
        `Assunto: ${subject || 'Contato pelo site'}`,
        `Mensagem:`,
        `${message}`
      ].join('\n'),
      html: this.buildContactHtml({ name, email, phone, subject, message })
    });

    return { ok: true, messageId: result.messageId };
  }
}

module.exports = { EmailService };
