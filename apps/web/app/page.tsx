"use client";
import { Component, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { change, editCharacter, ids, open, restore, useGame, type Content } from "@/lib/game";
import Creator from "@/components/Creator";
import { controls } from "@/lib/controller";
import { timing } from "@/lib/motion";
import Hud from "@/components/Hud";
import Panels from "@/components/Panels";
import CampusMap from "@/components/Map";
const Overview = dynamic(() => import("@/scene/Overview"), { ssr: false });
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
  const view = useGame((s) => s.view),
    creating = useGame((s) => !s.character || s.editing),
    flat = useGame((s) => s.flat),
    ready = useGame((s) => s.ready),
    panel = useGame((s) => s.panel);
  const reduced = useReducedMotion();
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
    function openLink() {
      if (location.hash === "#passport") open("missions");
      else if (location.hash === "#character") editCharacter();
      else return;
      history.replaceState(history.state, "", location.pathname + location.search);
    }
    openLink();
    window.addEventListener("hashchange", openLink);
    if (!useGame.getState().flat) {
      const ctx = document.createElement("canvas").getContext("webgl2");
      if (!ctx) change({ flat: true, unavailable: true });
      ctx?.getExtension("WEBGL_lose_context")?.loseContext();
    }
    setMounted(true);
    return () => window.removeEventListener("hashchange", openLink);
  }, []);
  useEffect(() => {
    if (!mounted || creating) return;
    if (flat) change({ ready: true });
    return controls(flat);
  }, [flat, mounted, view, creating]);
  if (mounted && creating) return <Creator />;
  return (
    <main className="game">
      {mounted &&
        (flat ? (
          <div className="flat-view">
            <CampusMap />
          </div>
        ) : (
          <SafeView>{view === "walk" ? <World /> : <Overview />}</SafeView>
        ))}
      {mounted && ready && (
        <>
          <Hud />
          <AnimatePresence>
            {panel && <Panels panel={panel} />}
          </AnimatePresence>
        </>
      )}
      <AnimatePresence initial={false}>
        {!ready && (
          <motion.div
            className="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : timing.screen }}
          >
            <img src="/snsu-seal.png" alt="SNSU seal" width="88" height="88" />
            <h1>Kampus<span>Konek</span></h1>
            <p>Explore. Discover. Connect. Belong.</p>
            <div role="progressbar" aria-label="Loading campus" />
            <button onClick={() => change({ flat: true })}>Open 2D map</button>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
export default function Home() {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <MotionConfig reducedMotion="user">
        <Explorer />
      </MotionConfig>
    </QueryClientProvider>
  );
}
