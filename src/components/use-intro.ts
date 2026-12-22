"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Phase = "opening" | "intro" | "landing";
type Exit = "complete" | "skip" | "fallback";
const OPENING_KEY = "royal-estate-opening-seen";
const OPENING_LIMIT = 1350;
const WAIT_LIMIT = 7000;

export function useIntro(videoSrc?: string, resumeTower = false) {
  const [phase, setPhase] = useState<Phase>(resumeTower ? "landing" : "opening");
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const [cannotPlay, setCannotPlay] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const explore = useRef<HTMLButtonElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const active = useRef(false);
  const playback = useRef(0);
  const openingPending = useRef(!resumeTower);
  const skipOpening = useRef<boolean | undefined>(undefined);
  const timeout = useRef<number | null>(null);
  const connectVideo = useCallback((element: HTMLVideoElement | null) => {
    video.current = element;
  }, []);

  const clearWait = useCallback(() => {
    if (timeout.current !== null) window.clearTimeout(timeout.current);
    timeout.current = null;
  }, []);

  const shouldSkipOpening = useCallback(() => {
    if (skipOpening.current !== undefined) return skipOpening.current;
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(OPENING_KEY) === "1";
      window.sessionStorage.setItem(OPENING_KEY, "1");
    } catch {
      // Restricted storage still allows a framed opening.
    }
    skipOpening.current = seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return skipOpening.current;
  }, []);

  const finish = useCallback((exit: Exit) => {
    if (exit === "skip") shouldSkipOpening();
    const shouldFocus = exit === "skip" || document.activeElement === skipRef.current;
    openingPending.current = false;
    playback.current += 1;
    active.current = false;
    clearWait();
    video.current?.pause();
    setPlaying(false);
    setFailed(exit === "fallback");
    setPhase("landing");
    if (shouldFocus) window.requestAnimationFrame(() => explore.current?.focus({ preventScroll: true }));
  }, [clearWait, shouldSkipOpening]);

  const waitForPlayback = useCallback(() => {
    if (!active.current || timeout.current !== null) return;
    timeout.current = window.setTimeout(() => finish("fallback"), WAIT_LIMIT);
  }, [finish]);

  const play = useCallback((manual = false) => {
    const player = video.current;
    if (!player || !videoSrc || active.current) return;

    openingPending.current = false;
    const currentPlayback = ++playback.current;
    active.current = true;
    setFailed(false);
    setPlaying(false);
    setMuted(false);
    setProgress(0);
    setPhase("intro");
    player.muted = false;
    if (player.getAttribute("src") !== videoSrc || player.error) {
      player.setAttribute("src", videoSrc);
      player.load();
    } else {
      player.currentTime = 0;
    }
    waitForPlayback();

    void player.play().catch((error: unknown) => {
      if (manual || !(error instanceof DOMException) || error.name !== "NotAllowedError") throw error;
      if (currentPlayback !== playback.current || !active.current) return;
      player.muted = true;
      setMuted(true);
      return player.play();
    }).catch(() => {
      if (currentPlayback === playback.current && active.current) finish("fallback");
    });
    if (manual) window.requestAnimationFrame(() => skipRef.current?.focus());
  }, [finish, videoSrc, waitForPlayback]);

  const completeOpening = useCallback(() => {
    if (!openingPending.current) return;
    openingPending.current = false;
    if (!shouldSkipOpening() && videoSrc) play();
    else finish("complete");
  }, [finish, play, shouldSkipOpening, videoSrc]);

  useEffect(() => {
    let disposed = false;
    let openingTimer: number | undefined;
    queueMicrotask(() => {
      if (disposed || !openingPending.current) return;
      if (shouldSkipOpening()) finish("complete");
      else openingTimer = window.setTimeout(completeOpening, OPENING_LIMIT);
    });
    const player = video.current;
    return () => {
      disposed = true;
      window.clearTimeout(openingTimer);
      if (!active.current) return;
      active.current = false;
      playback.current += 1;
      clearWait();
      player?.pause();
    };
  }, [clearWait, completeOpening, finish, shouldSkipOpening]);

  return {
    phase, completeOpening, playing, muted, progress, failed, cannotPlay, connectVideo,
    explore, skipRef, play, finish, waitForPlayback,
    toggleSound() {
      const player = video.current;
      if (!active.current || !player) return;
      player.muted = !player.muted;
      setMuted(player.muted);
    },
    onPlaying() {
      if (active.current) {
        clearWait();
        setPlaying(true);
      }
    },
    onTimeUpdate() {
      const player = video.current;
      if (!active.current || !player || !Number.isFinite(player.duration) || player.duration <= 0) return;
      if (!player.seeking && !player.paused && player.readyState >= 3) clearWait();
      setProgress(player.currentTime / player.duration);
    },
    onEnded() {
      if (active.current) finish("complete");
    },
    onError() {
      if (!active.current) return;
      if (video.current?.error?.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED) setCannotPlay(true);
      finish("fallback");
    },
  };
}
