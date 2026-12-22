"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { project } from "../project";
import mapping from "../tower-b-mapping.json";
import styles from "./tower-explorer.module.css";

type View = "overview" | "transition" | "tower" | "amenity-transition" | "amenities";
type Destination = "tower" | "amenities";
type FloorSelection = { tower: "B"; floorId: string; floor: number };
type Entry = {
  player: HTMLVideoElement;
  destination: Destination;
  timer?: number;
  finishing: boolean;
};

const overview = mapping.overview;
const tower = mapping.tower;
const media = project.media.explorer;
const BUFFER_LIMIT = 8000;
// The podium amenity deck in the overview image's 1672 × 941 viewBox.
const amenityPath = "M615 656L646 653 716 654 753 660 780 661 914 659 952 660 978 653 1045 653 1065 662 1080 694 1071 703 994 701 741 703 607 700Z";

function clearDeadline(entry: Entry) {
  window.clearTimeout(entry.timer);
  entry.timer = undefined;
}

function demoAvailability(floor: number) {
  // Keep the demo counts stable across repeated visits to the same floor.
  const total = 4 + (floor * 17 % 3);
  const available = (floor * 19 + Math.floor(floor / 3) * 3) % (total + 1);
  const status = available === 0 ? "Sold out" : available === total ? "Available" : "Partially available";
  return { total, available, status };
}

export function TowerExplorer({ initialFloor }: { initialFloor?: string }) {
  const router = useRouter();
  const initial = tower.floors.find(floor => floor.id === initialFloor);
  const [view, setView] = useState<View>(initialFloor !== undefined ? "tower" : "overview");
  const [videoVisible, setVideoVisible] = useState(false);
  const [error, setError] = useState("");
  const [hovered, setHovered] = useState<string>();
  const [selectedTower, setSelectedTower] = useState<string>();
  const [selectedFloor, setSelectedFloor] = useState<FloorSelection | undefined>(initial ? { tower: "B", floor: initial.floor, floorId: initial.id } : undefined);
  const player = useRef<HTMLVideoElement>(null);
  const still = useRef<HTMLImageElement>(null);
  const scene = useRef<HTMLElement>(null);
  const entry = useRef<Entry | null>(null);
  const isTower = view === "tower";
  const displayedTower = overview.towers.find((item) => item.id === (hovered ?? selectedTower));
  const showAmenities = view === "amenity-transition" || view === "amenities";
  const amenityHighlighted = hovered === "amenities";
  const displayedFloor = tower.floors.find((floor) => floor.id === (hovered ?? selectedFloor?.floorId));

  useEffect(() => {
    const video = player.current;
    return () => {
      if (entry.current) clearDeadline(entry.current);
      entry.current = null;
      video?.pause();
    };
  }, []);

  useEffect(() => {
    const control = view === "amenity-transition"
      ? scene.current
      : scene.current?.querySelector<HTMLSelectElement | HTMLButtonElement>("select, button");
    control?.focus({ preventScroll: true });
  }, [view]);

  function returnToOverview() {
    if (entry.current) clearDeadline(entry.current);
    entry.current = null;
    player.current?.pause();
    setVideoVisible(false);
    setHovered(undefined);
    setSelectedTower(undefined);
    setSelectedFloor(undefined);
    setError("");
    setView("overview");
  }

  function finishTransition() {
    const current = entry.current;
    if (!current || current.finishing) return;
    current.finishing = true;
    clearDeadline(current);
    current.player.pause();
    if (current.destination === "amenities") {
      entry.current = null;
      setVideoVisible(false);
      setView("amenities");
      return;
    }

    const reveal = (ready: boolean) => {
      if (entry.current !== current) return;
      clearDeadline(current);
      entry.current = null;
      setVideoVisible(false);
      if (ready) {
        setView("tower");
      } else {
        setError("The Tower B view couldn’t load. Try opening it again.");
        setView("overview");
      }
    };

    current.timer = window.setTimeout(() => reveal(false), BUFFER_LIMIT);
    const image = still.current;
    if (image) void image.decode().then(() => reveal(true), () => reveal(false));
    else reveal(false);
  }

  function waitForVideo() {
    const current = entry.current;
    if (current && !current.finishing && current.timer === undefined) {
      current.timer = window.setTimeout(finishTransition, BUFFER_LIMIT);
    }
  }

  function enter(destination: Destination) {
    const video = player.current;
    if (view !== "overview" || entry.current || !video) return;
    const current: Entry = { player: video, destination, finishing: false };
    entry.current = current;
    setError("");
    setHovered(undefined);
    setSelectedTower(undefined);
    setView(destination === "tower" ? "transition" : "amenity-transition");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishTransition();
      return;
    }

    const source = destination === "tower" ? media.transition : media.amenityTransition;
    video.muted = destination === "tower";
    if (video.getAttribute("src") !== source) video.src = source;
    else if (video.error) video.load();
    else video.currentTime = 0;
    waitForVideo();
    void video.play().catch(() => {
      if (entry.current === current) finishTransition();
    });
  }

  function selectTower(id: string) {
    setHovered(undefined);
    if (id === "tower-B") enter("tower");
    else setSelectedTower(id || undefined);
  }

  function clearFloor() {
    setSelectedFloor(undefined);
    scene.current?.querySelector("select")?.focus();
  }

  function selectFloor(selection: FloorSelection) {
    setHovered(undefined);
    setSelectedFloor(selection);
    router.push("/residences?view=floor&floor=" + encodeURIComponent(selection.floorId));
  }

  const frame = isTower ? tower : overview;
  const availability = displayedFloor && demoAvailability(displayedFloor.floor);
  const pinned = selectedFloor?.floorId === displayedFloor?.id;

  return (
    <section
      ref={scene}
      className={styles.explorer}
      aria-label={showAmenities ? "Outdoor Amenities" : (isTower ? "Tower B floor map" : "Aerial project overview")}
      aria-busy={view === "transition" || view === "amenity-transition"}
      tabIndex={-1}
      data-view={view}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          if (showAmenities) {
            returnToOverview();
            return;
          }
          clearFloor();
          setSelectedTower(undefined);
          setHovered(undefined);
        }
      }}
    >
      <Image
        ref={still}
        src={media.tower}
        width={tower.viewBox[2]}
        height={tower.viewBox[3]}
        alt=""
        loading="eager"
        unoptimized
        className={styles.closeup}
        data-visible={isTower}
      />
      {!showAmenities && (
      <svg className={styles.scene} viewBox={frame.viewBox.join(" ")} preserveAspectRatio="xMidYMid slice" role="group" aria-label="Project map">
        <g aria-hidden="true">
        {view === "overview" && overview.towers.map((item) => (
          <path
            key={item.id}
            id={item.id}
            d={item.d}
            className={styles.towerMask}
            data-active={displayedTower?.id === item.id}
            onPointerEnter={(event) => { if (event.pointerType !== "touch") setHovered(item.id); }}
            onPointerLeave={() => setHovered(undefined)}
            onClick={() => selectTower(item.id)}
          />
        ))}
        {isTower && <g className={styles.floorLayer}>{tower.floors.map((floor) => (
          <path
            key={floor.id}
            id={floor.id}
            d={floor.d}
            className={styles.floorMask}
            data-selected={selectedFloor?.floorId === floor.id}
            data-active={displayedFloor?.id === floor.id}
            onPointerEnter={(event) => { if (event.pointerType !== "touch") setHovered(floor.id); }}
            onPointerLeave={() => setHovered(undefined)}
            onClick={() => selectFloor({ tower: "B", floorId: floor.id, floor: floor.floor })}
          />
        ))}</g>}
        </g>
        {view === "overview" && (
          <path
            d={amenityPath}
            className={styles.amenityMask}
            role="button"
            tabIndex={0}
            aria-label="Explore Outdoor Amenities"
            data-active={amenityHighlighted}
            onFocus={() => setHovered("amenities")}
            onBlur={() => setHovered(undefined)}
            onPointerEnter={(event) => { if (event.pointerType !== "touch") setHovered("amenities"); }}
            onPointerLeave={() => setHovered(undefined)}
            onClick={() => enter("amenities")}
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              enter("amenities");
            }}
          />
        )}
      </svg>
      )}
      <video
        ref={player}
        preload="none"
        playsInline
        aria-hidden="true"
        tabIndex={-1}
        className={styles.transition}
        data-visible={videoVisible}
        onPlaying={() => {
          const current = entry.current;
          if (!current || current.finishing) return;
          clearDeadline(current);
          setVideoVisible(true);
        }}
        onWaiting={waitForVideo}
        onStalled={waitForVideo}
        onTimeUpdate={() => {
          const current = entry.current;
          if (current && !current.finishing && current.player.readyState >= 3 && !current.player.paused) clearDeadline(current);
        }}
        onEnded={finishTransition}
        onError={finishTransition}
      />

      <div className={styles.controls} role="group" aria-label="Tower controls">
      {(view === "transition" || isTower) && (
        <button type="button" className={styles.back} onClick={returnToOverview}>
          ← Overview
        </button>
      )}

      {view === "overview" && (
        <>
        <select
          className={styles.picker}
          aria-label="Choose a tower"
          value={selectedTower ?? ""}
          onChange={(event) => selectTower(event.target.value)}
        >
          <option value="">Choose a tower</option>
          {overview.towers.map((item) => <option key={item.id} value={item.id}>Tower {item.tower}</option>)}
        </select>
        <button type="button" className={styles.back} onClick={() => enter("amenities")}>Outdoor Amenities</button>
        </>
      )}

      {isTower && (
        <select
          className={styles.picker}
          aria-label="Choose a floor in Tower B"
          value={selectedFloor?.floorId ?? ""}
          onChange={(event) => {
            const floor = tower.floors.find((item) => item.id === event.target.value);
            if (floor) selectFloor({ tower: "B", floorId: floor.id, floor: floor.floor });
            else setSelectedFloor(undefined);
          }}
        >
          <option value="">Choose a floor</option>
          {tower.floors.map((floor) => <option key={floor.id} value={floor.id}>Floor {floor.floor}</option>)}
        </select>
      )}

      </div>

      {showAmenities && (
        <div className={styles.amenityView} data-revealed={view === "amenities"} inert={view !== "amenities"}>
          <iframe
            className={styles.amenityTour}
            src="/tour/index.html?amenity=mandir&embed=1#amenities/mandir"
            title="Outdoor Amenities 360° tour"
          />
          <div className={styles.amenityControls}>
            <button className={styles.back} type="button" onClick={returnToOverview}>← Overview</button>
          </div>
        </div>
      )}

      {view === "overview" && amenityHighlighted && (
        <aside className={styles.card} aria-label="Outdoor Amenities">
          <h2>Outdoor Amenities</h2>
          <p className={styles.towerHint}>Select to explore</p>
        </aside>
      )}

      {view === "overview" && !amenityHighlighted && displayedTower && (
        <aside className={styles.card} aria-label={`Tower ${displayedTower.tower} overview`}>
          <p className={styles.kicker}>Royal Estate</p>
          <h2>Tower {displayedTower.tower}</h2>
          <p className={styles.towerHint}>{displayedTower.tower === "B" ? "Select to explore" : "Overview only"}</p>
        </aside>
      )}

      {isTower && displayedFloor && availability && (
        <aside className={styles.card} aria-label={`Tower B floor ${displayedFloor.floor} demo availability`} data-pinned={pinned}>
          <div className={styles.cardHeading}>
            <div>
              <p className={styles.kicker}>Tower B</p>
              <h2>Floor {displayedFloor.floor}</h2>
            </div>
            {pinned && (
              <button type="button" className={styles.dismiss} aria-label="Clear floor selection" onClick={clearFloor}>×</button>
            )}
          </div>
          <p className={styles.availability}>
            <span>{availability.status}</span>
            <small>Demo availability</small>
          </p>
          <div className={styles.availabilityBar} aria-hidden="true">
            {Array.from({ length: availability.total }, (_, unit) => (
              <span key={unit} data-available={unit < availability.available} />
            ))}
          </div>
          <dl className={styles.counts}>
            <div><dt>Total apartments</dt><dd>{availability.total}</dd></div>
            <div><dt>Available</dt><dd>{availability.available}</dd></div>
            <div><dt>Sold</dt><dd>{availability.total - availability.available}</dd></div>
          </dl>
          {pinned && selectedFloor && <button className={styles.viewPlan} type="button" onClick={() => selectFloor(selectedFloor)}>View floor plan →</button>}
        </aside>
      )}
      {error && <p role="status" className={styles.error}>{error}</p>}
    </section>
  );
}
