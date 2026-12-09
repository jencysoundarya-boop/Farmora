"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ExternalLink,
  MapPin,
  Navigation,
  Store,
  Tractor,
} from "lucide-react";

export interface MapLocationPin {
  id: string;
  name: string;
  type: "FARM" | "MARKET";
  district: string;
  subtitle: string;
  lat: number;
  lng: number;
}

declare global {
  interface Window {
    google?: {
      maps: {
        Map: new (
          el: HTMLElement,
          opts: Record<string, unknown>
        ) => unknown;
        Marker: new (opts: Record<string, unknown>) => {
          addListener: (ev: string, cb: () => void) => void;
        };
        InfoWindow: new (opts: Record<string, unknown>) => {
          open: (map: unknown, marker: unknown) => void;
        };
      };
    };
  }
}

export function MarketMap({
  pins,
  selectedDistrict,
}: {
  pins: MapLocationPin[];
  selectedDistrict?: string;
}) {
  const filtered =
    selectedDistrict && selectedDistrict !== "all"
      ? pins.filter((p) => p.district === selectedDistrict)
      : pins;

  const [activePin, setActivePin] = useState<MapLocationPin | null>(
    filtered[0] || pins[0] || null
  );
  const [googleLoaded, setGoogleLoaded] = useState(false);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    if (!apiKey || typeof window === "undefined") return;

    if (window.google?.maps) {
      setGoogleLoaded(true);
      return;
    }

    const existingScript = document.getElementById("farmora-google-maps-sdk");
    if (existingScript) {
      existingScript.addEventListener("load", () => setGoogleLoaded(true));
      return;
    }

    const script = document.createElement("script");
    script.id = "farmora-google-maps-sdk";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}`;
    script.async = true;
    script.defer = true;
    script.onload = () => setGoogleLoaded(true);
    document.head.appendChild(script);
  }, [apiKey]);

  useEffect(() => {
    if (!googleLoaded || !window.google?.maps || !mapContainerRef.current) {
      return;
    }

    const centerPin = activePin || filtered[0] || { lat: 11.0168, lng: 76.9558 };
    const map = new window.google.maps.Map(mapContainerRef.current, {
      center: { lat: centerPin.lat, lng: centerPin.lng },
      zoom: 10,
      mapTypeControl: false,
      streetViewControl: false,
    });

    for (const pin of filtered) {
      const marker = new window.google.maps.Marker({
        position: { lat: pin.lat, lng: pin.lng },
        map,
        title: pin.name,
      });

      const info = new window.google.maps.InfoWindow({
        content: `<div style="font-family:sans-serif;padding:4px;"><strong>${pin.name}</strong><br/><span style="font-size:12px;color:#555;">${pin.subtitle}</span></div>`,
      });

      marker.addListener("click", () => {
        setActivePin(pin);
        info.open(map, marker);
      });
    }
  }, [googleLoaded, filtered, activePin]);

  const directionsUrl = activePin
    ? `https://www.google.com/maps/dir/?api=1&destination=${activePin.lat},${activePin.lng}`
    : "https://www.google.com/maps";

  return (
    <div className="bg-white rounded-2xl border border-[#E8EDE8] overflow-hidden shadow-xs">
      <div className="px-5 py-3.5 border-b border-[#E8EDE8] flex flex-wrap items-center justify-between gap-2 bg-[#F7FAF6]">
        <div className="flex items-center gap-2">
          <Navigation className="w-4 h-4 text-[#104D32]" />
          <h3 className="text-sm font-semibold text-[#104D32]">
            Google Maps — Nearby Farms &amp; Mandis
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#EAF5EC] text-[#104D32]">
            {apiKey && googleLoaded
              ? "Google Maps Live"
              : "Interactive Fallback (Set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY)"}
          </span>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#104D32] hover:underline"
          >
            Open in Google Maps <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3">
        {/* Map Canvas */}
        <div className="md:col-span-2 relative min-h-[280px] bg-gradient-to-br from-[#F4F8F2] via-[#EBF4E8] to-[#FFF8E6]">
          {apiKey && googleLoaded ? (
            <div ref={mapContainerRef} className="w-full h-full min-h-[280px]" />
          ) : (
            <div className="p-6 relative h-full min-h-[280px] overflow-hidden">
              <svg
                className="absolute inset-0 w-full h-full opacity-30 pointer-events-none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <pattern
                    id="farmGrid"
                    width="40"
                    height="40"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 40 0 L 0 0 0 40"
                      fill="none"
                      stroke="#9FC4A4"
                      strokeWidth="0.8"
                    />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#farmGrid)" />
              </svg>

              <div className="relative z-10 flex flex-wrap gap-2.5 items-center justify-center pt-4">
                {filtered.map((pin) => {
                  const isSelected = activePin?.id === pin.id;
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => setActivePin(pin)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium shadow-sm transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[#104D32] text-white border-[#104D32] scale-105"
                          : "bg-white/95 text-[#183B2B] border-[#E8EDE8] hover:border-[#4CAF50]"
                      }`}
                    >
                      {pin.type === "FARM" ? (
                        <Tractor
                          className={`w-3.5 h-3.5 ${
                            isSelected ? "text-[#E8B94F]" : "text-[#4CAF50]"
                          }`}
                        />
                      ) : (
                        <Store
                          className={`w-3.5 h-3.5 ${
                            isSelected ? "text-[#E8B94F]" : "text-[#6B4E2E]"
                          }`}
                        />
                      )}
                      <span>{pin.name}</span>
                    </button>
                  );
                })}
              </div>

              {activePin && (
                <div className="mt-7 mx-auto max-w-md bg-white/95 backdrop-blur-xs border border-[#E8EDE8] rounded-xl p-4 shadow-sm relative z-10">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#4CAF50]">
                        {activePin.type === "FARM"
                          ? "Verified Farm"
                          : "Agricultural Market"}
                      </span>
                      <h4 className="text-sm font-bold text-[#104D32]">
                        {activePin.name}
                      </h4>
                      <p className="text-xs text-[#718078] mt-0.5">
                        {activePin.subtitle}
                      </p>
                      <a
                        href={directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#104D32] hover:underline mt-2"
                      >
                        Get Google Maps Directions{" "}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <MapPin className="w-4 h-4 text-[#104D32] shrink-0" />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Directory List */}
        <div className="border-t md:border-t-0 md:border-l border-[#E8EDE8] p-4 space-y-2.5 max-h-[280px] overflow-y-auto">
          <p className="text-xs font-semibold text-[#718078] uppercase tracking-wider">
            Locations ({filtered.length})
          </p>
          {filtered.map((pin) => (
            <button
              key={pin.id}
              type="button"
              onClick={() => setActivePin(pin)}
              className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                activePin?.id === pin.id
                  ? "bg-[#EAF5EC] border-[#4CAF50]/50"
                  : "bg-[#F7FAF6] border-[#E8EDE8] hover:bg-[#EAF5EC]/50"
              }`}
            >
              <p className="text-xs font-semibold text-[#104D32]">{pin.name}</p>
              <p className="text-[11px] text-[#718078]">
                {pin.district} • {pin.lat.toFixed(3)}, {pin.lng.toFixed(3)}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
