"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";

export function LanguageSwitcher({
  variant = "light",
}: {
  variant?: "light" | "dark";
}) {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const buttonClasses =
    variant === "dark"
      ? "bg-white/10 hover:bg-white/20 border-white/20 text-white"
      : "bg-[#FFF8E6] hover:bg-[#E8F5E9] border-[#E6E1D3] text-[#0F4D2E]";

  return (
    <div ref={ref} className="relative inline-block text-left">
      <button
        type="button"
        aria-label="Change language"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${buttonClasses}`}
      >
        <Globe className="w-3.5 h-3.5 shrink-0" />
        <span>{language === "ta" ? "தமிழ்" : "English"}</span>
        <ChevronDown className="w-3 h-3 opacity-80" />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Select language"
          className="absolute right-0 mt-1.5 w-36 bg-white border border-[#E6E1D3] rounded-xl shadow-lg py-1 z-50 text-xs text-[#16241B]"
        >
          {[
            { code: "en" as const, label: "English" },
            { code: "ta" as const, label: "தமிழ்" },
          ].map((opt) => (
            <li key={opt.code}>
              <button
                type="button"
                role="option"
                aria-selected={language === opt.code}
                onClick={() => {
                  setLanguage(opt.code);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-left hover:bg-[#FFF8E6] cursor-pointer ${
                  language === opt.code ? "font-semibold text-[#0F4D2E]" : ""
                }`}
              >
                <span>{opt.label}</span>
                {language === opt.code && (
                  <Check className="w-3.5 h-3.5 text-[#4CAF50]" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
