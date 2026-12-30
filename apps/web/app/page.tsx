"use client";
import { Component, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { change, restore, useGame, type Content } from "@/lib/game";
import { ids } from "@/lib/game";
import { controls } from "@/lib/controller";
import Hud from "@/components/Hud";
import Panels from "@/components/Panels";
import CampusMap from "@/components/Map";
const World = dynamic(() => import("@/scene/World"), { ssr: false });
class SafeView extends Component<{ children: React.ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    change({ flat: true, unavailable: true });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
function Explorer() {
  const [mounted, setMounted] = useState(false);
  const flat = useGame((s) => s.flat),
    ready = useGame((s) => s.ready),
    panelOpen = useGame((s) => !!s.panel);
  const { data } = useQuery<Content>({
    queryKey: ["content"],
    retry: false,
    staleTime: 30000,
    queryFn: async () => {
      const res = await fetch("/campus-api/content");
      if (!res.ok) throw new Error();
      return res.json();
    },
  });
  useEffect(() => {
    if (
      data?.articles?.length &&
      data.places.length === ids.length &&
      data.places.every((p) => ids.includes(p.id))
    )
      change({ content: data });
  }, [data]);
  useEffect(() => {
    restore();
    if (!useGame.getState().flat) {
      const ctx = document.createElement("canvas").getContext("webgl2");
      if (!ctx) change({ flat: true, unavailable: true });
      ctx?.getExtension("WEBGL_lose_context")?.loseContext();
    }
    setMounted(true);
  }, []);
  useEffect(() => {
    if (!mounted) return;
    if (flat) change({ ready: true });
    return controls(flat);
  }, [flat, mounted]);
  return (
    <main className="game">
      {mounted &&
        (flat ? (
          <div className="flat-view">
            <CampusMap />
          </div>
        ) : (
          <SafeView>
            <World />
          </SafeView>
        ))}
      {!ready && (
        <div className="loading">
          <img src="/icon.svg" alt="" width="60" />
          <h1>KampusKonek</h1>
          <p>Explore. Discover. Connect. Belong.</p>
          <div />
          <button onClick={() => change({ flat: true })}>Open 2D map</button>
        </div>
      )}
      {mounted && ready && (
        <>
          <Hud />
          {panelOpen && <Panels />}
        </>
      )}
    </main>
  );
}
export default function Home() {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <Explorer />
    </QueryClientProvider>
  );
}
