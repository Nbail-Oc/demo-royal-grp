"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type SVGProps } from "react";
import { flushSync } from "react-dom";
import { project } from "../project";
import { TowerExplorer } from "./tower-explorer";
import { useIntro } from "./use-intro";
import styles from "./project-experience.module.css";

type IconName = "menu" | "diagonal" | "replay" | "skip" | "close";
type Panel = keyof typeof project.panels;

function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  const paths: Record<IconName, string> = {
    menu: "M2.5 4h11m-11 4h11m-11 4h11",
    diagonal: "M4 12 12 4M5 4h7v7",
    replay: "M2.5 3.5v4h4m-4 0a5.65 5.65 0 1 1 .8 4",
    skip: "m3 4 4 4-4 4m5-8 4 4-4 4",
    close: "m4 4 8 8m0-8-8 8",
  };
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d={paths[name]} />
    </svg>
  );
}

export function ProjectExperience({ videoSrc, logo, returnFloor, openOverview = false }: { videoSrc?: string; logo?: string; returnFloor?: string; openOverview?: boolean }) {
  const {
    phase, completeOpening, playing, muted, progress, failed, films, index, standalone, ended, connectVideo,
    explore, skipRef, play, finish, waitForPlayback,
    toggleSound, onPlaying, onTimeUpdate, onEnded, onError,
  } = useIntro(videoSrc, openOverview || returnFloor !== undefined);
  const isLanding = phase === "landing";
  const dialog = useRef<HTMLDialogElement>(null);
  const [exploring, setExploring] = useState(openOverview || returnFloor !== undefined);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const secondaryNav = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState<Panel>("enquiry");
  const panelContent = project.panels[panel];

  function openPanel(nextPanel: Panel) {
    if (menuOpen) menuButton.current?.focus();
    flushSync(() => {
      setPanel(nextPanel);
      setMenuOpen(false);
    });
    dialog.current?.showModal();
  }

  function closeExplorer() {
    flushSync(() => setExploring(false));
    explore.current?.focus({ preventScroll: true });
  }

  return (
    <div
      className={styles.shell}
      data-phase={phase}
      data-exploring={exploring}
      data-framed="true"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        if (!isLanding) finish("skip");
        else if (menuOpen) {
          setMenuOpen(false);
          menuButton.current?.focus();
        }
      }}
    >
      <header className={styles.header} inert={!isLanding}>
        <Link href="/" onClick={() => setExploring(false)} className={styles.brand} aria-label={project.developer + ", project home"}>
          {logo && <Image src={logo} alt="" width={58} height={58} className={styles.logo} unoptimized />}
          <span className={styles.wordmark}>
            Today Royal Group
            <span>Loyal Made Us Today Royal</span>
          </span>
        </Link>
        <nav aria-label="Main navigation" className={styles.nav}>
          <Link href="/" onClick={(event) => { if (exploring) { event.preventDefault(); closeExplorer(); } }} aria-current={!exploring ? "page" : undefined}>Home</Link>
          {!exploring && films.slice(0, 2).map((film, i) => (
            <button type="button" key={film.src} onClick={() => {
              setMenuOpen(false);
              play(i, true);
            }}>{film.label}</button>
          ))}
          <div id="project-nav-links" ref={secondaryNav} className={styles.navSecondary} data-menu={menuOpen} inert={exploring}>
            <button type="button" onClick={() => openPanel("about")}>About Us</button>
            <button type="button" onClick={() => { setMenuOpen(false); setExploring(true); }}>Projects</button>
            <button type="button" onClick={() => openPanel("careers")}>Careers</button>
            <button type="button" onClick={() => openPanel("buyers")}>Buyers Guide</button>
          </div>
          <Link href="/residences?view=find" className={styles.findHome}>Find a Home</Link>
          <button type="button" className={styles.contact} onClick={() => openPanel("enquiry")}>Contact Us</button>
          {!exploring && (
            <button type="button" className={styles.menuToggle} aria-label="More navigation"
              aria-controls="project-nav-links" aria-expanded={menuOpen} ref={menuButton}
              onClick={() => {
                if (menuOpen) setMenuOpen(false);
                else {
                  flushSync(() => setMenuOpen(true));
                  secondaryNav.current?.querySelector("button")?.focus();
                }
              }}>
              <Icon name={menuOpen ? "close" : "menu"} />
            </button>
          )}
        </nav>
      </header>

      <main className={styles.main}>
        <section className={styles.hero} aria-label={isLanding ? project.name : "Project film"}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && phase === "opening") completeOpening();
          }}>
          <div className={styles.media}>
            <Image
              src={project.media.landing}
              alt="Aerial architectural rendering of Royal Estate and its landscaped grounds"
              aria-hidden={!isLanding}
              fill
              preload
              sizes="100vw"
              unoptimized
              className={`${styles.still} ${styles.landingStill}`}
            />
          </div>

          <div className={styles.filmWindow} aria-hidden="true">
            <video
              ref={connectVideo}
              poster={project.media.poster}
              tabIndex={-1}
              playsInline
              preload="none"
              className={styles.video}
              onPlaying={onPlaying}
              onWaiting={waitForPlayback}
              onStalled={waitForPlayback}
              onTimeUpdate={onTimeUpdate}
              onEnded={onEnded}
              onError={onError}
            />
          </div>
          <div className={styles.scrim} aria-hidden="true" />

          <div className={styles.content} hidden={!isLanding} inert={exploring}>
            <h1 className={styles.title} aria-label="Royal Estate">
              <span className={styles.titleTop}>royal</span>
              <span className={styles.titleBottom}>estate</span>
            </h1>
            <div className={styles.actions}>
              {failed && (
                <span className={styles.filmStatus} role="status">Playback interrupted</span>
              )}
              {videoSrc && (
                <button className={styles.replay} type="button" onClick={() => play(2, true)}>
                  <Icon name="replay" /> Replay intro
                </button>

              )}
              <button type="button" ref={explore} className={styles.explore} onClick={() => setExploring(true)}>
                Explore project <Icon name="diagonal" />
              </button>
            </div>
          </div>

          {!isLanding && (
            <div className={styles.introControls}>
              {playing && (
                <span className={styles.introProgress} aria-hidden="true">
                  <span style={{ transform: `scaleX(${progress})` }} />
                </span>
              )}
              {!standalone && (
                <div className={styles.chapters} role="group" aria-label="Jump to film">
                  {films.map((film, i) => (
                    <button type="button" className={styles.skip} key={film.src}
                      aria-current={index === i ? "step" : undefined}
                      onClick={() => play(i)}>{film.label}</button>
                  ))}
                </div>
              )}
              {ended && standalone && (
                <button className={styles.skip} type="button" onClick={() => play(index, true)}>
                  <Icon name="replay" /> Replay
                </button>
              )}
              {playing && (
                <button className={styles.skip} type="button" onClick={toggleSound}>
                  {muted ? "Play with sound" : "Mute sound"}
                </button>
              )}
              <button className={styles.skip} type="button" ref={skipRef} onClick={() => finish("skip")}>
                {standalone ? "Back" : <>Skip intro <Icon name="skip" /></>}
              </button>
            </div>
          )}
          {exploring && <TowerExplorer initialFloor={returnFloor} />}
        </section>

      </main>

      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="panel-title"
        aria-describedby="panel-description"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className={styles.dialogContent}>
          <button
            type="button"
            className={styles.close}
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            <Icon name="close" />
          </button>
          <h2 id="panel-title">{panelContent.title}</h2>
          <p id="panel-description">{panelContent.description}</p>
        </div>
      </dialog>
    </div>
  );
}
