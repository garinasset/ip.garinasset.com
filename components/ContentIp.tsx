"use client";

import LoadingDots from "@/components/LoadingDots";
import type { IpInfo } from "@/lib/api";
import { countryCodeToFlag, toDMS } from "@/lib/ip";

interface ContentIpProps {
  ip: string;
  data: IpInfo | null;
  loading: boolean;
}

export default function ContentIp({ ip, data, loading }: ContentIpProps) {
  const country = data?.country
    ? `${countryCodeToFlag(data.country)} ${data.country.toUpperCase()}`
    : undefined;
  const locationParts = [data?.city, data?.region, country]
    .filter((value): value is string => Boolean(value?.trim()));
  const location = [...new Set(locationParts)].join(", ") || "None";
  const longitude = typeof data?.longitude === "number" && Number.isFinite(data.longitude)
    && Math.abs(data.longitude) <= 180 ? toDMS(data.longitude, "lon") : "None";
  const latitude = typeof data?.latitude === "number" && Number.isFinite(data.latitude)
    && Math.abs(data.latitude) <= 90 ? toDMS(data.latitude, "lat") : "None";

  return (
    <section className="query-ip-info w-full bg-[rgba(232,240,252,0.72)] py-6 text-left">
      <div className="flex items-center justify-center gap-2 px-4">
        <h1 className="min-w-0 break-all text-center text-sm font-bold leading-tight text-[#000099] sm:text-2xl">
          {data?.ip ?? ip}
        </h1>
        <span className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] leading-[1.25] font-bold text-white ${ip.includes(":") ? "bg-[#1d4ed8]" : "bg-[#b45309]"}`}>
          {ip.includes(":") ? "IPv6" : "IPv4"}
        </span>
      </div>

      <div className="mt-4 flex min-h-6 items-center justify-center gap-2 text-center text-base text-slate-800">
        <svg aria-hidden="true" viewBox="0 0 24 24" className={`h-5 w-5 shrink-0 text-[#3b73bd]${loading ? " location-icon-loading" : ""}`}>
          <path d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z" fill="none" stroke="currentColor" strokeWidth="1.7" />
          <circle cx="12" cy="9" r="2.3" fill="none" stroke="currentColor" strokeWidth="1.7" />
        </svg>
        {loading ? <span role="status" className="sr-only">正在加载位置</span> : <span>{location}</span>}
      </div>
      <div className="mt-1 text-center text-[13px] text-slate-600">
        {loading ? <LoadingDots /> : `${longitude} · ${latitude}`}
      </div>

      <div className="mt-6 border-t border-[#d6dfe9] pt-5">
        {(["ISP", "ASN", "ASO"] as const).map((label, index) => (
          <div key={label} className={`break-words text-center text-sm leading-6 text-slate-800 sm:text-[15px] ${index === 0 ? "mb-1" : ""}`}>
            {loading ? <LoadingDots /> : data?.[label] ?? "None"}
          </div>
        ))}
      </div>
    </section>
  );
}
