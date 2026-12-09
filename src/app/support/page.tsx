"use client";

import React, { useState } from "react";
import { CheckCircle2, HelpCircle, Mail, MessageSquare, Phone } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Button } from "@/components/ui/Button";
import { useLanguage } from "@/components/providers/LanguageProvider";

const FAQS = [
  {
    q_en: "How fresh is the produce on FARMORA?",
    q_ta: "FARMORA-வில் உள்ள விளைபொருட்கள் எவ்வளவு புதியவை?",
    a_en: "All listings are harvested directly by verified local farmers and dispatched in morning or evening delivery windows.",
    a_ta: "சரிபார்க்கப்பட்ட உள்ளூர் விவசாயிகளால் அறுவடை செய்யப்பட்டு காலை மற்றும் மாலை நேரங்களில் நேரடியாக விநியோகிக்கப்படுகின்றன.",
  },
  {
    q_en: "How do Pazhamudhir shops get bulk pricing?",
    q_ta: "பழமுதிர் கடைகளுக்கு மொத்த விலை எவ்வாறு கிடைக்கும்?",
    a_en: "Sign in with a Business Buyer account or visit the Pazhamudhir Bulk Portal. Wholesale rates apply automatically when a supplier's minimum order quantity is met.",
    a_ta: "வணிக வாங்குபவர் கணக்கில் உள்நுழைந்து பழமுதிர் மொத்த விற்பனைத் தளத்தில் குறைந்தபட்ச அளவைத் தேர்ந்தெடுத்தால் மொத்த விலை தானாகப் பொருந்தும்.",
  },
  {
    q_en: "Can I cancel an order after placing it?",
    q_ta: "ஆர்டர் செய்த பிறகு ரத்து செய்ய முடியுமா?",
    a_en: "Orders can be cancelled before the farmer accepts and begins preparing the harvest.",
    a_ta: "விவசாயி ஆர்டரை ஏற்று தயாரிப்பதற்கு முன்பு நீங்கள் ஆர்டரை ரத்து செய்யலாம்.",
  },
];

export default function SupportPage() {
  const { language, t } = useLanguage();
  const [orderRef, setOrderRef] = useState("");
  const [issue, setIssue] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!issue.trim()) return;
    setSubmitted(true);
    setOrderRef("");
    setIssue("");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7]">
      <SiteHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F4D2E] flex items-center gap-2">
            <HelpCircle className="w-7 h-7 text-[#4CAF50]" />
            {t("support")} & Help Center
          </h1>
          <p className="text-sm text-[#5C6B61] mt-1">
            {language === "ta"
              ? "ஆர்டர் சிக்கல்கள், பண்ணை விநியோகம் மற்றும் கணக்கு உதவிக்கான மையம்."
              : "Contextual help, FAQs, and order issue support for customers, Pazhamudhir shops, and farmers."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <h2 className="text-lg font-bold text-[#0F4D2E]">
              {language === "ta" ? "அடிக்கடி கேட்கப்படும் கேள்விகள்" : "Frequently Asked Questions"}
            </h2>
            {FAQS.map((f, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-[#E6E1D3] p-5 space-y-1.5"
              >
                <h3 className="text-sm font-bold text-[#0F4D2E]">
                  {language === "ta" ? f.q_ta : f.q_en}
                </h3>
                <p className="text-xs text-[#5C6B61] leading-relaxed">
                  {language === "ta" ? f.a_ta : f.a_en}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-[#E6E1D3] p-5 space-y-3">
              <h2 className="text-base font-bold text-[#0F4D2E] flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#4CAF50]" />
                {language === "ta" ? "உதவி கோரிக்கை" : "Report an Order Issue"}
              </h2>
              {submitted ? (
                <div className="bg-[#E8F5E9] text-[#0F4D2E] text-xs p-3.5 rounded-xl flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {language === "ta"
                      ? "உங்கள் கோரிக்கை பதிவு செய்யப்பட்டது. எங்கள் குழு விரைவில் தொடர்பு கொள்ளும்."
                      : "Your support request has been logged. Our team will follow up shortly."}
                  </span>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  <input
                    type="text"
                    placeholder="Order ID (e.g. FRM-2026-1001)"
                    value={orderRef}
                    onChange={(e) => setOrderRef(e.target.value)}
                    className="w-full border border-[#E6E1D3] rounded-xl px-3 py-2 text-xs"
                  />
                  <textarea
                    required
                    rows={3}
                    placeholder={
                      language === "ta"
                        ? "உங்கள் சிக்கலை விவரிக்கவும்..."
                        : "Describe your issue..."
                    }
                    value={issue}
                    onChange={(e) => setIssue(e.target.value)}
                    className="w-full border border-[#E6E1D3] rounded-xl p-3 text-xs"
                  />
                  <Button type="submit" fullWidth size="sm">
                    {language === "ta" ? "சமர்ப்பி" : "Submit Ticket"}
                  </Button>
                </form>
              )}
            </div>

            <div className="bg-[#FFF8E6] rounded-2xl border border-[#E6E1D3] p-5 space-y-2 text-xs text-[#0F4D2E]">
              <p className="font-bold">Direct Support Desk</p>
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#4CAF50]" /> +91 1800-425-FARM
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#4CAF50]" /> support@farmora.in
              </p>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
