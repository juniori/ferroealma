require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const { EmailService } = require('./services/emailService');

const app = express();
const PORT = process.env.PORT || 3001;
const WHATSAPP_NUMBER = process.env.WHATSAPP_NUMBER || '5521999999999';
const emailService = new EmailService();

app.use(express.json());

// Middleware para injetar variáveis de ambiente no HTML
app.get('/', (req, res) => {
  let html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  html = html.replace(
    /const WHATSAPP = '[^']*';/,
    `const WHATSAPP = '${WHATSAPP_NUMBER}';`
  );
  res.send(html);
});

// Middleware para arquivos estáticos
app.use(express.static(path.join(__dirname, '../public')));

// Rota de health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Servidor rodando normalmente' });
});

// Rota do formulário de revendedores
app.post('/api/reseller-interest', async (req, res) => {
  try {
    const { name, phone, email, city, channel, message } = req.body || {};

    if (!name || !phone || !email || !city || !channel) {
      return res.status(400).json({ success: false, message: 'Preencha todos os campos obrigatórios.' });
    }

    const result = await emailService.sendResellerInterestEmail({
      name,
      phone,
      email,
      city,
      channel,
      message
    });

    if (!result.ok) {
      return res.status(202).json({
        success: true,
        message: 'Interesse recebido! Caso prefira atendimento imediato, fale conosco pelo WhatsApp.'
      });
    }

    return res.json({ success: true, message: 'Interesse enviado com sucesso.' });
  } catch (error) {
    console.error('Erro ao enviar interesse:', error);
    return res.status(500).json({ success: false, message: 'Não foi possível enviar o interesse no momento.' });
  }
});

// Rota do formulário de contato geral
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body || {};

    if (!name || !email || !message) {
      return res.status(400).json({ success: false, message: 'Por favor, preencha nome, e-mail e mensagem.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Informe um endereço de e-mail válido.' });
    }

    const result = await emailService.sendContactEmail({
      name,
      email,
      phone,
      subject,
      message
    });

    if (!result.ok) {
      return res.status(202).json({
        success: true,
        message: 'Mensagem recebida! Como o envio automático de e-mail ainda está em configuração, você também pode nos chamar diretamente no WhatsApp.'
      });
    }

    return res.json({ success: true, message: 'Mensagem enviada com sucesso! Retornaremos em breve.' });
  } catch (error) {
    console.error('Erro ao enviar contato:', error);
    return res.status(500).json({ success: false, message: 'Não foi possível enviar sua mensagem no momento.' });
  }
});

// Tratamento de erro 404
app.use((req, res) => {
  let html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  html = html.replace(
    /const WHATSAPP = '[^']*';/,
    `const WHATSAPP = '${WHATSAPP_NUMBER}';`
  );
  res.status(404).send(html);
});

// Executa o servidor apenas localmente
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
    console.log(`📁 Arquivos estáticos servidos de: public/`);
  });
}

module.exports = app;
