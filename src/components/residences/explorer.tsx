"use client";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  describe,
  floors,
  formatNumber,
  getFloor,
  getItem,
  inventory,
  items,
  money,
  references,
  type Item,
} from "../../data/residences";
import { project } from "../../project";
import { Catalogue, type Actions } from "./catalogue";
import { Comparison } from "./comparison";
import { EmiDialog } from "./emi-dialog";
import { Icon } from "./icon";
import { PlanViewer } from "./plan-viewer";
import { useCollection, validIds } from "./storage";
import s from "./residences.module.css";

const tabs = [
  { id: "floor", name: "Floor plan", icon: "map" },
  { id: "find", name: "Find a Home", icon: "search" },
  { id: "saved", name: "Saved", icon: "save" },
  { id: "compare", name: "Compare", icon: "compare" },
] as const;
export function ResidenceExplorer() {
  const params = useSearchParams();
  const view = params.get("unit") ? "unit" : (params.get("view") ?? "floor");
  const tab =
    tabs.some((t) => t.id === view) || view === "unit" ? view : "floor";
  const floor = getFloor(params.get("floor"));
  const unit = getItem(params.get("unit"));
  const saved = useCollection("saved"),
    comparison = useCollection("compare");
  const shared = params.get("ids");
  const compared =
    shared !== null ? validIds(shared.split(","), 5) : comparison.ids;
  const [active, setActive] = useState<string>();
  const [feedback, setFeedback] = useState("");
  const [manualLink, setManualLink] = useState("");
  const [financing, setFinancing] = useState<Item[]>([]);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const shareDialog = useRef<HTMLDialogElement>(null);
  const contactDialog = useRef<HTMLDialogElement>(null);
  const [sequence, setSequence] = useState(0);
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(""), 3500);
    return () => clearTimeout(timer);
  }, [feedback, sequence]);
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, [tab, unit?.id, floor?.id]);
  // Import links independently of browser storage, including after a fresh-device visit.
  useEffect(() => {
    if (shared !== null) comparison.write(validIds(shared.split(","), 5));
    // A URL import is a navigation event and must not overwrite subsequent edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shared]);
  function message(text: string) {
    setFeedback(text);
    setSequence((n) => n + 1);
  }
  function navigate(patch: Record<string, string | null>, replace = false) {
    const url = new URL(location.href);
    for (const [key, value] of Object.entries(patch)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.href === location.href) return;
    if (replace) window.history.replaceState(null, "", url);
    else {
      window.history.pushState(null, "", url);
      window.scrollTo(0, 0);
    }
  }
  function go(id: string) {
    navigate({ view: id, unit: null, from: null, ids: null });
  }
  function open(u: Item) {
    navigate({
      unit: u.id,
      from: tab === "unit" ? (params.get("from") ?? "floor") : tab,
      ids: null,
    });
  }
  const actions: Actions = {
    saved: saved.ids,
    compared,
    open,
    save: (u) => {
      const on = saved.ids.includes(u.id);
      if (on && tab === "saved") titleRef.current?.focus();
      saved.write(
        on ? saved.ids.filter((id) => id !== u.id) : [...saved.ids, u.id],
      );
      message(on ? "Removed from Saved" : u.title + " saved");
    },
    compare: (u) => {
      if (compared.includes(u.id)) {
        if (tab === "compare") titleRef.current?.focus();
        comparison.write(compared.filter((id) => id !== u.id));
        message("Removed from comparison");
      } else if (compared.length < 5) {
        comparison.write([...compared, u.id]);
        message(u.title + " added to Compare");
      } else {
        message("Five layouts selected. Remove one in Compare to add another.");
        return;
      }
      if (shared !== null) navigate({ ids: null }, true);
    },
  };
  async function share(u?: Item) {
    const url = new URL("/residences", location.origin);
    if (u) url.searchParams.set("unit", u.id);
    else {
      url.searchParams.set("view", "compare");
      url.searchParams.set("ids", compared.join(","));
    }
    if (navigator.share)
      try {
        await navigator.share({
          title: u?.title ?? "Royal Estate comparison",
          url: url.href,
        });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    try {
      await navigator.clipboard.writeText(url.href);
      message("Link copied");
    } catch {
      setManualLink(url.href);
      shareDialog.current?.showModal();
    }
  }
  const actualOnFloor = floor
    ? inventory.filter((u) => u.flat?.floorId === floor.id)
    : [];
  const showingFlats = actualOnFloor.length > 0;
  const floorList = showingFlats ? actualOnFloor : references;
  const title =
    tab === "floor"
      ? floor
        ? "Floor " + floor.number
        : "Tower B floor plan"
      : tab === "unit"
        ? (unit?.title ?? "Layout unavailable")
        : tab === "find"
          ? "Find a Home"
          : tab === "saved"
            ? "Saved residences"
            : "Compare residences";
  const description =
    tab === "floor"
      ? floor && !showingFlats
        ? "Reference plan · Floor assignment and availability unconfirmed."
        : "Explore the layouts on the Tower B reference drawing."
      : tab === "unit"
        ? unit
          ? describe(unit) + (unit.layout.type ? " · " + unit.layout.type : "")
          : "This link no longer matches a published record."
        : tab === "find"
          ? inventory.length
            ? "Explore published flats and reference layouts."
            : "Six reference layouts from the Tower B drawing. Flat inventory awaits confirmation."
          : tab === "saved"
            ? "Your personal collection on this device."
            : "Explore your selections side by side.";
  const towerHref =
    "/?tower=B" + (floor ? "&floor=" + encodeURIComponent(floor.id) : "");
  const isPlan = tab === "floor" || tab === "unit";
  const backTab =
    tabs.find((entry) => entry.id === params.get("from")) ?? tabs[0];
  const unitSaved = !!unit && saved.ids.includes(unit.id);
  const unitCompared = !!unit && compared.includes(unit.id);
  return (
    <div className={s.app} data-plan={isPlan}>
      <header className={s.header}>
        <Link href="/" className={s.brand}>
          <Image
            src={project.media.logo}
            alt=""
            width={42}
            height={48}
            unoptimized
          />
          <span>
            Today Royal Group<small>Loyal Made Us Today Royal</small>
          </span>
        </Link>
        {isPlan ? (
          <>
            {tab === "floor" ? (
              <Link className={s.backLink} href={towerHref}>
                <Icon name="back" />
                Tower Overview
              </Link>
            ) : (
              <button className={s.backLink} onClick={() => go(backTab.id)}>
                <Icon name="back" />
                {backTab.name}
              </button>
            )}
            <nav className={s.siteNav} aria-label="Main navigation">
              <Link href="/">Home</Link>
              <button onClick={() => contactDialog.current?.showModal()}>
                Contact Us
              </button>
            </nav>
          </>
        ) : (
          <>
            <nav className={s.nav} aria-label="Residence explorer">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  aria-current={tab === t.id ? "page" : undefined}
                  onClick={() => go(t.id)}
                >
                  <Icon name={t.icon} size={16} />
                  {t.name}
                  {(t.id === "saved" || t.id === "compare") && (
                    <b>
                      {t.id === "saved" ? saved.ids.length : compared.length}
                    </b>
                  )}
                </button>
              ))}
            </nav>
            <Link href={towerHref} className={s.exit}>
              Tower view <Icon name="diagonal" size={15} />
            </Link>
          </>
        )}
      </header>
      <main className={s.main}>
        <div
          className={isPlan ? s.planWorkspace : undefined}
          data-unit={tab === "unit"}
        >
          <div className={s.banner}>
            <div className={s.heroCopy}>
              <div className={s.heroKicker}>
                Royal Estate <i /> Tower B
              </div>
              <h1 ref={titleRef} tabIndex={-1}>
                {title}
              </h1>
              <p>{description}</p>
            </div>
            {tab === "floor" && (
              <label className={s.floorSelect}>
                Selected floor
                <select
                  aria-label="Selected Tower B floor"
                  value={floor?.id ?? ""}
                  onChange={(e) => navigate({ floor: e.target.value })}
                >
                  <option value="">Reference plan</option>
                  {floors.map((f) => (
                    <option key={f.id} value={f.id}>
                      Floor {f.number}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {params.has("floor") && !floor && (
            <p className={s.notice}>
              This floor identifier is unavailable. The Tower B reference plan
              is shown.
            </p>
          )}
          {shared !== null &&
            shared.split(",").filter(Boolean).length !== compared.length && (
              <p className={s.notice}>
                This link included unavailable, repeated or excess selections.
                The remaining layouts are shown.
              </p>
            )}
          {tab === "floor" && (
            <>
              <div className={s.drawing}>
                <PlanViewer active={active} focusPlan={setActive} open={open} />
              </div>
              <aside className={s.index}>
                <div className={s.indexHead}>
                  <span className={s.eyebrow}>
                    {showingFlats ? "Floor inventory" : "Tower B · Plan index"}
                  </span>
                  <h2>{showingFlats ? "Choose a flat" : "Choose a layout"}</h2>
                </div>
                <div className={s.indexRows}>
                  {floorList.map((u) => (
                    <button
                      key={u.id}
                      className={s.indexRow}
                      data-active={active === u.id}
                      onMouseEnter={() => setActive(u.id)}
                      onMouseLeave={() => setActive(undefined)}
                      onFocus={() => setActive(u.id)}
                      onBlur={() => setActive(undefined)}
                      onClick={() => open(u)}
                    >
                      <span className={s.thumb}>
                        <Image
                          src={u.layout.isometric ?? u.layout.plan}
                          alt=""
                          fill
                          unoptimized
                        />
                      </span>
                      <span>
                        <strong>{u.title}</strong>
                        <small>
                          {u.layout.bedrooms} BHK
                          {u.layout.isometric ? " · Isometric view" : ""}
                        </small>
                      </span>
                      <Icon name="next" size={15} />
                    </button>
                  ))}
                </div>
              </aside>
            </>
          )}
          {tab === "unit" &&
            (unit ? (
              <>
                <div className={s.drawing}>
                  <PlanViewer key={unit.id} item={unit} open={open} />
                </div>
                <aside className={s.detail}>
                  <div>
                    <span className={s.eyebrow}>
                      {unit.flat ? "Flat details" : "Layout details"}
                    </span>
                    <h2>
                      {unit.layout.bedrooms} BHK{" "}
                      {unit.flat ? "residence" : "layout"}
                    </h2>
                    <dl>
                      <div>
                        <dt>Plan identifier</dt>
                        <dd>{unit.layout.key}</dd>
                      </div>
                      <div>
                        <dt>Drawing label</dt>
                        <dd>{formatNumber(unit.layout.drawingLabel)}</dd>
                      </div>
                      <div>
                        <dt>Floor assignment</dt>
                        <dd>
                          {getFloor(unit.flat?.floorId)?.number ??
                            "Unconfirmed"}
                        </dd>
                      </div>
                      <div>
                        <dt>Availability</dt>
                        <dd>{unit.flat?.availability ?? "Unconfirmed"}</dd>
                      </div>
                      {unit.flat?.price !== undefined && (
                        <div>
                          <dt>Price</dt>
                          <dd>{money(unit.flat.price)}</dd>
                        </div>
                      )}
                    </dl>
                    <p className={s.small}>
                      The drawing label’s area definition and measurement unit
                      await confirmation.
                    </p>
                    {unit.layout.rooms && (
                      <details className={s.roomList}>
                        <summary>Room dimensions</summary>
                        <dl>
                          {unit.layout.rooms.map(([room, size]) => (
                            <div key={room}>
                              <dt>{room}</dt>
                              <dd>{size}</dd>
                            </div>
                          ))}
                        </dl>
                      </details>
                    )}
                  </div>
                  <div className={s.detailLinks}>
                    <button
                      onClick={() => actions.compare(unit)}
                      aria-pressed={unitCompared}
                      aria-label={
                        unitCompared
                          ? "Remove from comparison " + unit.title
                          : "Compare " + unit.title
                      }
                    >
                      <Icon
                        name={unitCompared ? "check" : "compare"}
                        size={16}
                      />
                      {unitCompared ? "Added to compare" : "Add to compare"}
                    </button>
                    <button onClick={() => setFinancing([unit])}>
                      <Icon name="calc" size={16} />
                      Estimate EMI
                    </button>
                    <button onClick={() => share(unit)}>
                      <Icon name="share" size={16} />
                      Share
                    </button>
                  </div>
                </aside>
              </>
            ) : (
              <div className={s.empty}>
                <button className={s.primary} onClick={() => go("find")}>
                  Browse layouts <Icon name="arrow" />
                </button>
              </div>
            ))}
          {tab === "floor" && (
            <p className={s.footnote}>
              <Icon name="map" size={16} /> Select a unit on the plan or a layout
              from the index.
            </p>
          )}
          {isPlan && (
            <nav className={s.planActions} aria-label="Residence explorer">
              <button onClick={() => go("find")}>Find a Home</button>
              <button onClick={() => go("compare")}>
                Compare Flats {compared.length > 0 && <b>{compared.length}</b>}
              </button>
              {unit ? (
                <button
                  className={s.bookmark}
                  aria-label={(unitSaved ? "Unsave " : "Save ") + unit.title}
                  title={unitSaved ? "Remove from saved" : "Save this layout"}
                  aria-pressed={unitSaved}
                  onClick={() => actions.save(unit)}
                >
                  <Icon name={unitSaved ? "check" : "save"} size={21} />
                </button>
              ) : (
                <button
                  className={s.bookmark}
                  aria-label="Saved residences"
                  title="Saved residences"
                  onClick={() => go("saved")}
                >
                  <Icon name="save" size={21} />
                  {saved.ids.length > 0 && <b>{saved.ids.length}</b>}
                </button>
              )}
            </nav>
          )}
        </div>
        {(tab === "find" || tab === "saved") && (
          <Catalogue
            records={
              tab === "find"
                ? items
                : items.filter((u) => saved.ids.includes(u.id))
            }
            params={params}
            change={(patch) => navigate(patch, true)}
            savedOnly={tab === "saved"}
            actions={actions}
            find={() => go("find")}
            compareSelected={() => go("compare")}
            finance={(item) => setFinancing([item])}
          />
        )}
        {tab === "compare" && (
          <Comparison
            units={compared.map((id) => getItem(id)!)}
            actions={actions}
            find={() => go("find")}
            share={() => share()}
            finance={() => setFinancing(compared.map((id) => getItem(id)!))}
          />
        )}
      </main>
      {isPlan && (
        <dialog
          ref={contactDialog}
          className={s.modal}
          aria-labelledby="residence-contact-title"
        >
          <div className={s.modalHead}>
            <h2 id="residence-contact-title">{project.panels.enquiry.title}</h2>
            <button
              className={s.iconButton}
              onClick={() => contactDialog.current?.close()}
              aria-label="Close contact dialog"
            >
              <Icon name="close" />
            </button>
          </div>
          <p>{project.panels.enquiry.description}</p>
        </dialog>
      )}
      <div role="status" className={s.toast} data-show={!!feedback}>
        {feedback}
      </div>
      {!!financing.length && (
        <EmiDialog units={financing} close={() => setFinancing([])} />
      )}
      <dialog
        ref={shareDialog}
        className={s.modal}
        aria-label="Copy share link"
      >
        <div className={s.modalHead}>
          <h2>Share link</h2>
          <button
            className={s.iconButton}
            onClick={() => shareDialog.current?.close()}
            aria-label="Close share dialog"
          >
            <Icon name="close" />
          </button>
        </div>
        <label className={s.field}>
          Copy this link
          <input
            readOnly
            value={manualLink}
            onFocus={(e) => e.target.select()}
          />
        </label>
      </dialog>
    </div>
  );
}
