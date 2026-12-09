export interface IntegrationStatus {
  name: string;
  configured: boolean;
  mode: "LIVE" | "SANDBOX_FALLBACK";
  details: string;
}

export function getIntegrationStatuses(): IntegrationStatus[] {
  return [
    {
      name: "Payment Gateway",
      configured: Boolean(process.env.PAYMENT_GATEWAY_KEY),
      mode: process.env.PAYMENT_GATEWAY_KEY ? "LIVE" : "SANDBOX_FALLBACK",
      details: process.env.PAYMENT_GATEWAY_KEY
        ? `Connected (${process.env.PAYMENT_GATEWAY_PROVIDER || "Configured"})`
        : "Sandbox fallback active — configure PAYMENT_GATEWAY_KEY in .env for live payments.",
    },
    {
      name: "OTP Verification",
      configured: Boolean(process.env.OTP_API_KEY),
      mode: process.env.OTP_API_KEY ? "LIVE" : "SANDBOX_FALLBACK",
      details: process.env.OTP_API_KEY
        ? `Connected (${process.env.OTP_PROVIDER || "Configured"})`
        : "Not configured — email/password auth active; set OTP_API_KEY to enable SMS/WhatsApp OTP.",
    },
    {
      name: "Live Market Price Feed",
      configured: Boolean(process.env.MARKET_DATA_API_KEY),
      mode: process.env.MARKET_DATA_API_KEY ? "LIVE" : "SANDBOX_FALLBACK",
      details: process.env.MARKET_DATA_API_KEY
        ? "Connected to verified mandi feed"
        : "Using clearly labeled Dev Seed Reference data until MARKET_DATA_API_KEY is configured.",
    },
    {
      name: "Google Maps & Geolocation",
      configured: Boolean(
        process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
          process.env.MAPS_PROVIDER_KEY
      ),
      mode:
        process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
        process.env.MAPS_PROVIDER_KEY
          ? "LIVE"
          : "SANDBOX_FALLBACK",
      details:
        process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
        process.env.MAPS_PROVIDER_KEY
          ? "Google Maps JS API active"
          : "Interactive fallback + Google Maps Directions links active; set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY in .env for embedded Google Maps tiles.",
    },
    {
      name: "Email / SMS / WhatsApp Notifications",
      configured: Boolean(
        process.env.SMTP_HOST ||
          process.env.SMS_PROVIDER_KEY ||
          process.env.WHATSAPP_PROVIDER_KEY
      ),
      mode:
        process.env.SMTP_HOST || process.env.SMS_PROVIDER_KEY
          ? "LIVE"
          : "SANDBOX_FALLBACK",
      details:
        "In-app notifications active; configure SMTP_HOST / SMS_PROVIDER_KEY / WHATSAPP_PROVIDER_KEY for external dispatch.",
    },
  ];
}
