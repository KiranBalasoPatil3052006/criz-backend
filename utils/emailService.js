const nodemailer = require('nodemailer');

// Create transporter
const createTransporter = () => {
  // For Gmail, use environment variables
  // For production, configure your own SMTP server
  const config = {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER || 'your-email@gmail.com',
      pass: process.env.SMTP_PASS || 'your-app-password'
    }
  };

  return nodemailer.createTransport(config);
};

const transporter = createTransporter();

// Send registration confirmation email
const sendRegistrationEmail = async (player, match) => {
  try {
    const mailOptions = {
      from: process.env.SMTP_FROM || '"Fair Team Match" <noreply@fairteammatch.com>',
      to: player.email,
      subject: "You're in the Game!",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Registration Confirmed</title>
        </head>
        <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 100%);">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
            <tr>
              <td>
                <div style="background: rgba(255, 255, 255, 0.05); backdrop-filter: blur(10px); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 20px; padding: 50px 40px; text-align: center;">
                  <h1 style="color: #00f5ff; font-size: 36px; margin: 0 0 20px 0; text-shadow: 0 0 30px rgba(0, 245, 255, 0.5);">
                    You're In, ${player.name}!
                  </h1>

                  <div style="width: 80px; height: 4px; background: linear-gradient(90deg, #00f5ff, #ff00ff); margin: 0 auto 30px auto; border-radius: 2px;"></div>

                  <p style="color: #ffffff; font-size: 18px; line-height: 1.8; margin: 0 0 30px 0;">
                    Your journey begins now.
                  </p>

                  <div style="background: rgba(0, 245, 255, 0.1); border-radius: 12px; padding: 25px; margin: 30px 0;">
                    <p style="color: #00f5ff; font-size: 16px; margin: 0; font-weight: 600;">
                      Match: ${match.title}
                    </p>
                    <p style="color: #888; font-size: 14px; margin: 10px 0 0 0;">
                      Role: ${player.role.charAt(0).toUpperCase() + player.role.slice(1)}
                    </p>
                  </div>

                  <p style="color: #ff00ff; font-size: 20px; font-weight: 600; margin: 30px 0;">
                    Teams will be revealed soon...
                  </p>

                  <p style="color: #666; font-size: 14px; margin: 20px 0 0 0;">
                    Stay ready. Stay connected.
                  </p>
                </div>

                <p style="color: #444; font-size: 12px; text-align: center; margin: 30px 0 0 0;">
                  This is an automated message from Fair Team Match.
                </p>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log(`Registration email sent to ${player.email}`);
  } catch (err) {
    console.error(`Failed to send registration email to ${player.email}:`, err.message);
    // Don't throw - email failure shouldn't break registration
  }
};

// Send team reveal email
const sendTeamRevealEmail = async (player, match, teamName, dualPlayer) => {
  try {
    const isDualPlayer = dualPlayer && player._id.toString() === dualPlayer._id.toString();

    let subject, html;

    if (isDualPlayer) {
      // X-Factor email - cinematic and powerful
      subject = "You Are The X-Factor!";
      html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>X-Factor Revealed</title>
        </head>
        <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: linear-gradient(135deg, #0a0a0f 0%, #1a0a2e 100%);">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
            <tr>
              <td>
                <div style="background: rgba(255, 0, 255, 0.1); backdrop-filter: blur(10px); border: 2px solid #ff00ff; border-radius: 20px; padding: 50px 40px; text-align: center;">
                  <div style="font-size: 60px; margin-bottom: 20px;">⚡</div>

                  <h1 style="color: #ff00ff; font-size: 32px; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 4px; text-shadow: 0 0 50px rgba(255, 0, 255, 0.8);">
                    X-Factor
                  </h1>

                  <p style="color: #ffffff; font-size: 24px; margin: 0 0 30px 0;">
                    ${player.name}, Your Destiny Is Unique
                  </p>

                  <div style="width: 100px; height: 4px; background: linear-gradient(90deg, #ff00ff, #00f5ff, #ff00ff); margin: 0 auto 30px auto; border-radius: 2px;"></div>

                  <div style="background: rgba(255, 0, 255, 0.15); border-radius: 16px; padding: 30px; margin: 30px 0; border: 1px solid rgba(255, 0, 255, 0.3);">
                    <p style="color: #ffffff; font-size: 18px; line-height: 1.8; margin: 0;">
                      You are the <span style="color: #ff00ff; font-weight: 700;">X-Factor player</span>.
                    </p>
                    <p style="color: #ffffff; font-size: 18px; line-height: 1.8; margin: 20px 0 0 0;">
                      You will play for <span style="color: #00f5ff; font-weight: 700;">BOTH teams</span>.
                    </p>
                  </div>

                  <p style="color: #ffffff; font-size: 18px; line-height: 1.8; margin: 30px 0;">
                    Your role is <span style="color: #ff00ff; font-weight: 700;">CRUCIAL</span>.
                  </p>

                  <p style="color: #888; font-size: 14px; margin: 30px 0 0 0;">
                    The balance of the game rests in your hands.
                  </p>
                </div>

                <p style="color: #444; font-size: 12px; text-align: center; margin: 30px 0 0 0;">
                  Fair Team Match - Where Champions Are Made
                </p>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `;
    } else {
      // Normal team reveal email
      subject = `Your Team: ${teamName}!`;
      html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Team Revealed</title>
        </head>
        <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 100%);">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
            <tr>
              <td>
                <div style="background: rgba(255, 255, 255, 0.05); backdrop-filter: blur(10px); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 20px; padding: 50px 40px; text-align: center;">
                  <h1 style="color: #00f5ff; font-size: 28px; margin: 0 0 10px 0;">
                    Teams Revealed!
                  </h1>

                  <p style="color: #ffffff; font-size: 18px; margin: 0 0 30px 0;">
                    Hello, ${player.name}!
                  </p>

                  <div style="background: linear-gradient(135deg, rgba(0, 245, 255, 0.2), rgba(255, 0, 255, 0.2)); border-radius: 16px; padding: 40px; margin: 30px 0; border: 2px solid rgba(0, 245, 255, 0.5);">
                    <p style="color: #888; font-size: 14px; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 2px;">
                      You are on
                    </p>
                    <h2 style="color: #00f5ff; font-size: 42px; margin: 0; text-shadow: 0 0 30px rgba(0, 245, 255, 0.5);">
                      ${teamName}
                    </h2>
                  </div>

                  <div style="background: rgba(255, 255, 255, 0.05); border-radius: 12px; padding: 20px; margin: 30px 0;">
                    <p style="color: #888; font-size: 14px; margin: 0;">
                      Your Role: <span style="color: #00f5ff;">${player.role.charAt(0).toUpperCase() + player.role.slice(1)}</span>
                    </p>
                    <p style="color: #888; font-size: 14px; margin: 10px 0 0 0;">
                      Match: <span style="color: #ffffff;">${match.title}</span>
                    </p>
                  </div>

                  <p style="color: #ff00ff; font-size: 18px; font-weight: 600; margin: 30px 0;">
                    Time to show what you've got!
                  </p>
                </div>

                <p style="color: #444; font-size: 12px; text-align: center; margin: 30px 0 0 0;">
                  Fair Team Match - Where Champions Are Made
                </p>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `;
    }

    const mailOptions = {
      from: process.env.SMTP_FROM || '"Fair Team Match" <noreply@fairteammatch.com>',
      to: player.email,
      subject,
      html
    };

    await transporter.sendMail(mailOptions);
    console.log(`Team reveal email sent to ${player.email} (Team: ${teamName || 'X-Factor'})`);
  } catch (err) {
    console.error(`Failed to send team reveal email to ${player.email}:`, err.message);
    // Don't throw - email failure shouldn't break team generation
  }
};

module.exports = {
  sendRegistrationEmail,
  sendTeamRevealEmail,
  transporter
};
