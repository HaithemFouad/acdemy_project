import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as fs from "fs";
import * as nodemailer from "nodemailer";
import * as path from "path";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface OnboardingEmailInput {
  toEmail: string;
  fullName: string;
  departmentName: string;
  temporaryPassword: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService) {}

  async sendOnboardingEmail(input: OnboardingEmailInput): Promise<{
    sent: boolean;
    reason?: string;
    appDownloadUrl: string;
  }> {
    const appDownloadUrl = this.config.get<string>(
      "ATTENDANCE_APP_DOWNLOAD_URL",
      "https://humanraising.com/apps/hra-attendance.apk",
    );
    const user = this.config.get<string>("SMTP_USER", "").trim();
    const pass = this.config.get<string>("SMTP_PASS", "").trim();

    if (!user || !pass) {
      this.logger.warn(
        `SMTP_USER/SMTP_PASS not set in .env — skipped email to ${input.toEmail}`,
      );
      return { sent: false, reason: "SMTP_NOT_CONFIGURED", appDownloadUrl };
    }

    const host = this.config.get<string>("SMTP_HOST", "smtp.gmail.com");
    const port = Number(this.config.get<string>("SMTP_PORT", "587"));
    const secure = this.config.get<string>("SMTP_SECURE", "false") === "true";
    const from = this.config.get<string>(
      "MAIL_FROM",
      "Human Raising Academy <no-reply@humanraising.com>",
    );

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });

    const safeName = escapeHtml(input.fullName);
    const safeDept = escapeHtml(input.departmentName);
    const safeEmail = escapeHtml(input.toEmail);
    const safePassword = escapeHtml(input.temporaryPassword);
    const safeDownloadUrl = /^https?:\/\//i.test(appDownloadUrl)
      ? escapeHtml(appDownloadUrl)
      : "https://humanraising.com/apps/hra-attendance.apk";

    const logoCandidates = [
      path.resolve(process.cwd(), "public", "brand", "logo.png"),
      path.resolve(process.cwd(), "..", "public", "brand", "logo.png"),
    ];
    const logoPath = logoCandidates.find((p) => fs.existsSync(p));

    await transporter.sendMail({
      from,
      to: input.toEmail,
      subject: "بيانات حسابك في تطبيق الحضور والانصراف — أكاديمية هيومان ريزينج",
      attachments: logoPath
        ? [
            {
              filename: "logo.png",
              path: logoPath,
              cid: "hra-academy-logo",
            },
          ]
        : [],
      html: `
        <!DOCTYPE html>
        <html lang="ar" dir="rtl">
        <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:Tahoma,Arial,sans-serif;color:#0f172a;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:32px 16px;">
            <tr>
              <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
                  <!-- Header -->
                  <tr>
                    <td style="background-color:#14275e;padding:24px 28px;text-align:right;">
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                        <tr>
                          <td style="vertical-align:middle;">
                            <div style="font-size:18px;font-weight:700;color:#ffffff;line-height:1.4;">Human Raising Academy</div>
                            <div style="font-size:13px;color:#cbd5e1;margin-top:2px;">بوابة الموارد البشرية والحضور الذكي</div>
                          </td>
                          ${
                            logoPath
                              ? `<td align="left" style="vertical-align:middle;width:56px;">
                                   <img src="cid:hra-academy-logo" alt="Human Raising Academy" width="48" height="48" style="display:block;border-radius:10px;background:#ffffff;padding:4px;" />
                                 </td>`
                              : ""
                          }
                        </tr>
                      </table>
                    </td>
                  </tr>

                  <!-- Body -->
                  <tr>
                    <td style="padding:28px;text-align:right;line-height:1.8;">
                      <h2 style="margin:0 0 12px 0;font-size:20px;color:#14275e;">مرحباً ${safeName}،</h2>
                      <p style="margin:0 0 18px 0;font-size:14px;color:#334155;">
                        تم تفعيل حسابك الوظيفي بنجاح في قسم
                        <strong style="color:#0f172a;background:#eef2ff;padding:2px 8px;border-radius:6px;">${safeDept}</strong>.
                        يمكنك استخدام البيانات التالية لتسجيل الدخول إلى تطبيق الحضور والانصراف:
                      </p>

                      <!-- Credentials Card -->
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:22px;">
                        <tr>
                          <td style="padding:18px 20px;">
                            <div style="font-size:12px;color:#64748b;margin-bottom:4px;">البريد الإلكتروني الوظيفي</div>
                            <div dir="ltr" style="font-size:14px;font-weight:700;color:#0f172a;margin-bottom:14px;text-align:right;">${safeEmail}</div>
                            <div style="font-size:12px;color:#64748b;margin-bottom:4px;">كلمة المرور المؤقتة</div>
                            <div dir="ltr" style="display:inline-block;background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;padding:6px 12px;font-family:Consolas,monospace;font-size:15px;font-weight:700;color:#1e293b;letter-spacing:0.5px;">${safePassword}</div>
                          </td>
                        </tr>
                      </table>

                      <!-- CTA Button -->
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:20px;">
                        <tr>
                          <td align="center">
                            <a href="${safeDownloadUrl}" style="display:inline-block;background-color:#2563eb;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:12px 28px;border-radius:10px;">
                              تحميل تطبيق الحضور والانصراف (Android)
                            </a>
                          </td>
                        </tr>
                      </table>

                      <p style="margin:0 0 8px 0;font-size:12px;color:#64748b;text-align:center;">
                        أو انسخ الرابط التالي مباشرة:
                        <br />
                        <a href="${safeDownloadUrl}" dir="ltr" style="color:#2563eb;word-break:break-all;">${safeDownloadUrl}</a>
                      </p>
                    </td>
                  </tr>

                  <!-- Footer -->
                  <tr>
                    <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;text-align:center;font-size:12px;color:#64748b;line-height:1.6;">
                      حفاظاً على أمان حسابك، يُرجى عدم مشاركة كلمة المرور المؤقتة مع أي شخص وتغييرها فور تسجيل الدخول الأول.
                      <br />
                      © Human Raising Academy
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    });

    this.logger.log(`Sent onboarding email to ${input.toEmail}`);
    return { sent: true, appDownloadUrl };
  }
}
