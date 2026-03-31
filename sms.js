// sms.js
// Twilio SMS utility for Amura Agri-Life

const twilio = require('twilio');


// --- HARDCODE YOUR TWILIO CREDENTIALS AND ADMIN NUMBER BELOW ---
const accountSid = 'ACXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX'; // <-- Replace with your Twilio Account SID
const authToken  = 'your_auth_token_here';                // <-- Replace with your Twilio Auth Token
const fromNumber = '+1XXXXXXXXXX';                        // <-- Replace with your Twilio phone number
const adminNumber = '+917386832595';                      // <-- Admin mobile number

const client = twilio(accountSid, authToken);

async function sendSMS(to, body) {
  try {
    const msg = await client.messages.create({
      body,
      from: fromNumber,
      to
    });
    return { success: true, sid: msg.sid };
  } catch (err) {
    console.error('[Twilio SMS Error]', err.message);
    return { success: false, error: err.message };
  }
}

async function sendWhatsApp(to, body) {
  try {
    const msg = await client.messages.create({
      body,
      from: `whatsapp:${fromNumber}`, // Assuming fromNumber is WhatsApp enabled
      to: `whatsapp:${to}`
    });
    return { success: true, sid: msg.sid };
  } catch (err) {
    console.error('[Twilio WhatsApp Error]', err.message);
    return { success: false, error: err.message };
  }
}

module.exports = { sendSMS, sendWhatsApp, adminNumber };