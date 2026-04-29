import { Resend } from "resend";
import { ApiError } from "@/lib/api-error";
import { ErrorCode } from "@/lib/error-codes";

function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    throw new ApiError(ErrorCode.INTERNAL_ERROR, "Email is not configured (RESEND_API_KEY).");
  }
  return new Resend(key);
}

function fromAddress() {
  const from = process.env.EMAIL_FROM;
  if (!from) {
    throw new ApiError(ErrorCode.INTERNAL_ERROR, "Email is not configured (EMAIL_FROM).");
  }
  return from;
}

function appUrl() {
  const url = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (!url) {
    throw new ApiError(ErrorCode.INTERNAL_ERROR, "NEXT_PUBLIC_APP_URL is not set.");
  }
  return url;
}

export async function sendSignupVerificationEmail(to: string, rawToken: string) {
  const verifyUrl = `${appUrl()}/verify-email?token=${encodeURIComponent(rawToken)}`;
  const resend = getResend();
  const { error } = await resend.emails.send({
    from: fromAddress(),
    to,
    subject: "Verify your email",
    html: `
      <p>Thanks for signing up.</p>
      <p><a href="${verifyUrl}">Verify your email</a></p>
      <p>If the link expires, request a new one from the sign-in page.</p>
    `,
    text: `Verify your email: ${verifyUrl}`,
  });
  if (error) {
    throw new ApiError(ErrorCode.EMAIL_DELIVERY_FAILED, error.message || "Failed to send email.");
  }
}

export async function sendLoginNotificationEmail(to: string, meta: { ip: string; whenIso: string }) {
  const resend = getResend();
  const { error } = await resend.emails.send({
    from: fromAddress(),
    to,
    subject: "New sign-in to your account",
    html: `
      <p>We detected a successful sign-in to your account.</p>
      <ul>
        <li>Time: ${meta.whenIso}</li>
        <li>IP: ${meta.ip}</li>
      </ul>
      <p>If this was not you, reset your password immediately.</p>
    `,
    text: `New sign-in at ${meta.whenIso} from IP ${meta.ip}.`,
  });
  if (error) {
    throw new ApiError(ErrorCode.EMAIL_DELIVERY_FAILED, error.message || "Failed to send email.");
  }
}

export async function sendPasswordResetEmail(to: string, rawToken: string) {
  const resetUrl = `${appUrl()}/reset-password?token=${encodeURIComponent(rawToken)}`;
  const resend = getResend();
  const { error } = await resend.emails.send({
    from: fromAddress(),
    to,
    subject: "Reset your password",
    html: `
      <p>You requested a password reset.</p>
      <p><a href="${resetUrl}">Reset password</a></p>
      <p>This link expires in one hour. If you did not request this, you can ignore this email.</p>
    `,
    text: `Reset your password: ${resetUrl}`,
  });
  if (error) {
    throw new ApiError(ErrorCode.EMAIL_DELIVERY_FAILED, error.message || "Failed to send email.");
  }
}
