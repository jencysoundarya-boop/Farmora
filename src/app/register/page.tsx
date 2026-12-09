"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FarmoraLogo } from "@/components/ui/FarmoraLogo";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/components/providers/AuthProvider";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [role, setRole] = useState<"CUSTOMER" | "BUSINESS_BUYER" | "FARMER">(
    "CUSTOMER"
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [district, setDistrict] = useState("Coimbatore");
  const [farmName, setFarmName] = useState("");
  const [farmLocation, setFarmLocation] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          password,
          role,
          district,
          farmName,
          farmLocation,
          businessName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
        setLoading(false);
        return;
      }
      await refreshUser();
      if (role === "FARMER") router.push("/farmer");
      else if (role === "BUSINESS_BUYER") router.push("/business");
      else router.push("/");
    } catch {
      setError("Network error");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8E6] flex flex-col items-center justify-center p-4 py-10">
      <div className="w-full max-w-lg bg-white rounded-3xl border border-[#E6E1D3] p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <FarmoraLogo showTagline size="lg" />
          </div>
          <h1 className="text-xl font-bold text-[#0F4D2E] pt-2">
            Join the FARMORA Ecosystem
          </h1>
        </div>

        {/* Account Type Selector */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: "CUSTOMER", label: "Customer" },
            { id: "BUSINESS_BUYER", label: "Pazhamudhir B2B" },
            { id: "FARMER", label: "Farmer" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() =>
                setRole(opt.id as "CUSTOMER" | "BUSINESS_BUYER" | "FARMER")
              }
              className={`py-2.5 px-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                role === opt.id
                  ? "bg-[#0F4D2E] text-white border-[#0F4D2E]"
                  : "bg-[#FFFDF7] text-[#5C6B61] border-[#E6E1D3]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="border border-[#E6E1D3] rounded-xl px-3.5 py-2.5 text-sm"
            />
            <input
              type="tel"
              placeholder="Phone (+91)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="border border-[#E6E1D3] rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <input
            type="email"
            required
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-[#E6E1D3] rounded-xl px-3.5 py-2.5 text-sm"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (min 6 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="border border-[#E6E1D3] rounded-xl px-3.5 py-2.5 text-sm"
            />
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="border border-[#E6E1D3] rounded-xl px-3.5 py-2.5 text-sm bg-white"
            >
              <option value="Coimbatore">Coimbatore</option>
              <option value="Thanjavur">Thanjavur</option>
              <option value="Nilgiris">Nilgiris</option>
              <option value="Dindigul">Dindigul</option>
            </select>
          </div>

          {role === "FARMER" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#FFF8E6] p-3.5 rounded-xl border border-[#E6E1D3]">
              <input
                type="text"
                required
                placeholder="Farm Name (e.g. Green Acre)"
                value={farmName}
                onChange={(e) => setFarmName(e.target.value)}
                className="bg-white border border-[#E6E1D3] rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Village / Taluk"
                value={farmLocation}
                onChange={(e) => setFarmLocation(e.target.value)}
                className="bg-white border border-[#E6E1D3] rounded-xl px-3 py-2 text-sm"
              />
            </div>
          )}

          {role === "BUSINESS_BUYER" && (
            <div className="bg-[#FFF8E6] p-3.5 rounded-xl border border-[#E6E1D3]">
              <input
                type="text"
                required
                placeholder="Shop / Business Name (e.g. Sri Murugan Pazhamudhir)"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full bg-white border border-[#E6E1D3] rounded-xl px-3 py-2 text-sm"
              />
            </div>
          )}

          <Button type="submit" fullWidth size="lg" loading={loading}>
            Create {role === "FARMER" ? "Farmer" : role === "BUSINESS_BUYER" ? "Business" : "Customer"} Account
          </Button>
        </form>

        <p className="text-center text-xs text-[#5C6B61]">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-[#0F4D2E] underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
