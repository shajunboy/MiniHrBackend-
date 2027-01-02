// import nodemailer from 'nodemailer';

// const transporter = nodemailer.createTransport({
//   host: process.env.SMTP_HOST || 'smtp.gmail.com',
//   port: Number(process.env.SMTP_PORT || 587),
//   secure: Number(process.env.SMTP_PORT) === 465,
//   auth: {
//     user: process.env.SMTP_USER,
//     pass: process.env.SMTP_PASS,
//   },
// });

// export async function sendWelcomeEmail({ to, fullName, employeeId, tempPassword }) {
//   const loginUrl = process.env.APP_LOGIN_URL || 'http://localhost:5173/login';

//   const html = `
//     <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #0a0a0a; color: #f4f4f5; padding: 24px; border-radius: 12px; border: 1px solid #27272a;">
//       <h2 style="color: #10b981; margin-top: 0;">Welcome to the HR Portal</h2>
//       <p>Hi <strong>${fullName}</strong>,</p>
//       <p>Your employee account has been created. Use the credentials below for your first login:</p>
//       <div style="background: #18181b; padding: 16px; border-radius: 8px; border: 1px solid #27272a; margin: 16px 0;">
//         <p style="margin: 4px 0;"><strong>Employee ID:</strong> ${employeeId}</p>
//         <p style="margin: 4px 0;"><strong>Login Email:</strong> ${to}</p>
//         <p style="margin: 4px 0;"><strong>Temporary Password:</strong> <code style="color: #10b981; font-size: 15px;">${tempPassword}</code></p>
//       </div>
//       <p style="color: #fbbf24; font-size: 13px;">
//         <strong>Important:</strong> You will be required to change this temporary password immediately after your first login.
//       </p>
//       <a href="${loginUrl}" style="display: inline-block; margin-top: 12px; background: #10b981; color: #000; font-weight: bold; text-decoration: none; padding: 10px 20px; border-radius: 8px;">
//         Go to Login
//       </a>
//     </div>
//   `;

//   await transporter.sendMail({
//     from: `"HR Management System" <${process.env.SMTP_USER}>`,
//     to,
//     subject: 'Your HR Portal Account Credentials',
//     html,
//   });
// }

export async function sendWelcomeEmail({ to, fullName, employeeId, tempPassword }) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.MAIL_FROM;
  const loginUrl = process.env.APP_LOGIN_URL || 'http://localhost:5173/login';

  if (!apiKey || !senderEmail) {
    throw new Error('Missing BREVO_API_KEY or MAIL_FROM in environment variables');
  }

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #0d1936; color: #eff6ff; padding: 24px; border-radius: 12px; border: 1px solid #1d4ed8;">
      <h2 style="color: #60a5fa; margin-top: 0;">Welcome to the HR Portal</h2>
      <p>Hi <strong>${fullName}</strong>,</p>
      <p>Your employee account has been created. Use the credentials below for your first login:</p>
      <div style="background: #081229; padding: 16px; border-radius: 8px; border: 1px solid #1e3a8a; margin: 16px 0;">
        <p style="margin: 4px 0;"><strong>Employee ID:</strong> ${employeeId}</p>
        <p style="margin: 4px 0;"><strong>Login Email:</strong> ${to}</p>
        <p style="margin: 4px 0;"><strong>Temporary Password:</strong> <code style="color: #93c5fd; font-size: 15px;">${tempPassword}</code></p>
      </div>
      <p style="color: #fbbf24; font-size: 13px;">
        <strong>Important:</strong> You will be required to change this temporary password immediately after your first login.
      </p>
      <a href="${loginUrl}" style="display: inline-block; margin-top: 12px; background: #2563eb; color: #ffffff; font-weight: bold; text-decoration: none; padding: 10px 20px; border-radius: 8px;">
        Go to Login
      </a>
    </div>
  `;

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'HR Management System', email: senderEmail },
      to: [{ email: to, name: fullName }],
      subject: 'Your HR Portal Account Credentials',
      htmlContent: html,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Brevo API error ${res.status}: ${errText}`);
  }
}
