"use client";

import { useEffect, useMemo, useState } from "react";

import Brand from "@/components/Brand";
import Search from "@/components/Search";
import ContentClient from "@/components/ContentClient";
import ContentIp from "@/components/ContentIp";
import WorldMap from "@/components/WorldMap";
import Footer from "@/components/Footer";

import { fetchIpInfo, type IpInfo } from "@/lib/api";
import { getIpSpecialType } from "@/lib/ip";

export default function HomePageContent({ queryIp = "" }: { queryIp?: string }) {
  const mode = queryIp ? "query" : "home";

  const [data, setData] = useState<IpInfo | null>(null);
  const [loading, setLoading] = useState(Boolean(queryIp));
  const [error, setError] = useState("");
  const [stateQuery, setStateQuery] = useState(queryIp);

  const specialType = useMemo(() => queryIp ? getIpSpecialType(queryIp) : null, [queryIp]);
  const skipQuery = Boolean(specialType && !specialType.shouldQuery);
  const queryChanged = queryIp !== stateQuery;
  const currentData = queryChanged || skipQuery ? null : data;
  const queryLoading = !skipQuery && (loading || queryChanged);

  useEffect(() => {
    if (!queryIp || skipQuery) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setData(null);
      setLoading(false);
      setError("");
      setStateQuery(queryIp);
      return;
    }

    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      setData(null);
      setStateQuery(queryIp);

      try {
        const result = await fetchIpInfo(queryIp);

        if (!cancelled) {
          setData(result);
        }
      } catch (err) {
        console.error(err);

        if (!cancelled) {
          setError(
            "未收到服务器的正确响应, 请您检查网络连接或尝试刷新页面重试。",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [queryIp, skipQuery]);

  return (
    <>
      {mode === "home" ? (
        <main className="flex min-h-screen w-full flex-col items-center py-16 px-4 gap-4 font-[Arial,sans-serif]">

          <Brand mode="home" />
          <div className="w-full max-w-176">
            <Search mode="home" />
          </div>

          <ContentClient />

          <Footer />


        </main>
      ) : (
        <main className="relative isolate min-h-screen w-full flex flex-col items-center p-4 sm:px-16 lg:p-8 gap-6 font-[Arial,sans-serif]">

          <WorldMap data={currentData} loading={queryLoading} error={Boolean(!queryChanged && error)} specialType={specialType} />

          {/* Header section */}
          <div className="min-h-[calc(50vh+1.5rem)] w-full">
          <header className="query-header mx-auto flex w-full max-w-5xl flex-col items-center gap-5 lg:flex-row lg:items-center lg:gap-8">

            <div className="flex w-[7.5rem] shrink-0 justify-center">
              <Brand mode="query" />
            </div>

            <Search
              mode="query"
              initialIp={queryIp}
            />

          </header>
          </div>

          {/* Error section */}
          {!queryChanged && error && (
            <div className="text-center text-red-600">
              {error}
            </div>
          )}

          {/* Content section */}
          <div className="mt-auto w-[calc(100%+2rem)] sm:w-[calc(100%+8rem)] lg:w-[calc(100%+4rem)]">
            <ContentIp
              ip={queryIp}
              data={currentData}
              loading={queryLoading}
              specialType={specialType}
            />
          </div>

          {/* Footer section */}
          <div className="query-footer">
            <Footer />
          </div>


        </main>
      )}
    </>
  );
}