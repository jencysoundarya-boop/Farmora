"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FarmoraLogo } from "@/components/ui/FarmoraLogo";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/components/providers/AuthProvider";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (loginEmail: string, loginPass: string) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        setLoading(false);
        return;
      }
      await refreshUser();
      const redirect = searchParams.get("redirect");
      if (redirect) {
        router.push(redirect);
      } else if (data.user.role === "ADMIN") {
        router.push("/admin");
      } else if (data.user.role === "FARMER") {
        router.push("/farmer");
      } else if (data.user.role === "BUSINESS_BUYER") {
        router.push("/business");
      } else {
        router.push("/");
      }
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8E6] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E6E1D3] p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <FarmoraLogo showTagline size="lg" />
          </div>
          <h1 className="text-xl font-bold text-[#0F4D2E] pt-2">
            Sign in to FARMORA
          </h1>
          <p className="text-xs text-[#5C6B61]">
            Access Customer Shopping, Farmer Command Center, or Admin Platform
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-xl">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleLogin(email, password);
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-[#0F4D2E] mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full border border-[#E6E1D3] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F4D2E]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0F4D2E] mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-[#E6E1D3] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0F4D2E]"
            />
          </div>
          <Button type="submit" fullWidth size="lg" loading={loading}>
            Sign In
          </Button>
        </form>

        {/* Dev Quick Demo Accounts */}
        <div className="border-t border-[#E6E1D3] pt-5 space-y-2.5">
          <p className="text-[11px] font-semibold text-[#5C6B61] uppercase tracking-wider text-center">
            Development Demo Accounts (Quick Sign-In)
          </p>
          <div className="grid grid-cols-2 gap-2">
            {[
              {
                label: "Customer",
                email: "priya@farmora.in",
                pass: "Customer@123",
              },
              {
                label: "Pazhamudhir B2B",
                email: "pazhamudhir@farmora.in",
                pass: "Business@123",
              },
              {
                label: "Farmer (Siva)",
                email: "siva@farmora.in",
                pass: "Farmer@123",
              },
              {
                label: "Admin",
                email: "admin@farmora.in",
                pass: "Admin@123",
              },
            ].map((demo) => (
              <button
                key={demo.label}
                type="button"
                onClick={() => handleLogin(demo.email, demo.pass)}
                className="text-xs font-medium py-2 px-3 rounded-xl bg-[#FFF8E6] hover:bg-[#E8F5E9] border border-[#E6E1D3] text-[#0F4D2E] transition-colors cursor-pointer"
              >
                {demo.label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-center text-xs text-[#5C6B61]">
          New to FARMORA?{" "}
          <Link href="/register" className="font-semibold text-[#0F4D2E] underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FFF8E6]" />}>
      <LoginForm />
    </Suspense>
  );
}
