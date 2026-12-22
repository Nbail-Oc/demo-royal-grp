"use client";
import { flushSync } from "react-dom";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { describe, references, towerPlanBox, type Item } from "../../data/residences";
import { Icon } from "./icon";
import { IsometricTour } from "./isometric-tour";
import s from "./residences.module.css";

type Props = {
  item?: Item;
  active?: string;
  focusPlan?: (id?: string) => void;
  open: (item: Item) => void;
};
export function PlanViewer(props: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  const [iso, setIso] = useState(!!props.item?.layout.isometric);
  const [large, setLarge] = useState(false);
  const title = props.item
    ? iso
      ? "Furnished view"
      : "Apartment plan"
    : "Architectural floor plan";
  function board(enlarged: boolean) {
    return (
      <Drawing
        {...props}
        iso={iso}
        title={title}
        enlarged={enlarged}
        viewControl={
          props.item?.layout.isometric && (
            <div className={s.segments} aria-label="Plan view">
              <button aria-pressed={!iso} onClick={() => setIso(false)}>
                <Icon name="map" size={15} />
                2D plan
              </button>
              <button aria-pressed={iso} onClick={() => setIso(true)}>
                <Icon name="cube" size={15} />
                Isometric
              </button>
            </div>
          )
        }
        expand={() => {
          if (enlarged) modal.current?.close();
          else {
            flushSync(() => setLarge(true));
            modal.current?.showModal();
            modal.current?.querySelector<HTMLButtonElement>("[data-close-expanded]")?.focus();
          }
        }}
      />
    );
  }
  return (
    <>
      {board(false)}
      <dialog
        ref={modal}
        className={s.fullscreen}
        aria-label={title + ", expanded"}
        onClose={() => setLarge(false)}
      >
        {large && board(true)}
      </dialog>
    </>
  );
}
function Drawing({
  item,
  active,
  focusPlan,
  open,
  iso,
  title,
  enlarged,
  expand,
  viewControl,
}: Props & {
  iso: boolean;
  title: string;
  enlarged: boolean;
  expand: () => void;
  viewControl: React.ReactNode;
}) {
  const [zoom, setZoom] = useState(item?.layout.bedrooms === 2 ? 1.1 : 1);
  const scroll = useRef<HTMLDivElement>(null);
  const source = item
    ? iso && item.layout.isometric
      ? item.layout.isometric
      : item.layout.plan
    : undefined;
  useEffect(() => {
    const el = scroll.current;
    if (el)
      el.scrollTo(
        (el.scrollWidth - el.clientWidth) / 2,
        (el.scrollHeight - el.clientHeight) / 2,
      );
  }, [zoom]);
  const ratio = !item ? towerPlanBox.width / towerPlanBox.height : iso ? 4 / 3 : item.layout.planRatio;
  return (
    <section
      className={s.sheet}
      data-large={enlarged}
      data-kind={!item ? "floor" : iso ? "iso" : "unit"}
      aria-label={title}
    >
      <div className={s.sheetHeader}>
        <span>
          <Icon name="layers" size={17} />
          {title}
        </span>
        {viewControl || <small>TOWER B</small>}
      </div>
      <div
        ref={scroll}
        className={s.viewport}
        tabIndex={zoom > 1 ? 0 : -1}
        aria-label="Scrollable plan drawing"
      >
        <div
          className={s.sheetPaper}
          style={{ width: zoom * 100 + "%", height: zoom * 100 + "%" }}
        >
          <div
            className={s.illustration}
            style={{
              aspectRatio: ratio,
              width: `min(95cqw, ${ratio * 94}cqh)`,
            }}
          >
            {item && iso && item.layout.isometric ? (
              <IsometricTour source={item.layout.isometric} />
            ) : item && source ? (
              <Image
                src={source}
                fill
                unoptimized
                priority
                alt={`${item.title}, ${describe(item)}, ${title}`}
              />
            ) : (
              <svg
                className={s.floorPlan}
                viewBox={`${towerPlanBox.x} ${towerPlanBox.y} ${towerPlanBox.width} ${towerPlanBox.height}`}
                role="group"
                aria-label="Tower B reference drawing with six units around the lift lobby"
              >
                <g className={s.floorArt}>
                  <image href="/plans/tower-b-reference.svg" {...towerPlanBox} />
                  {references.map((ref) => {
                    function openUnit() {
                      if (enlarged) expand();
                      open(ref);
                    }

                    return (
                      <path
                        key={ref.id}
                        className={s.unitOutline}
                        d={ref.layout.outline}
                        role="button"
                        tabIndex={0}
                        aria-label={`Open ${ref.title}, ${ref.layout.bedrooms} BHK`}
                        data-active={active === ref.id}
                        onFocus={() => focusPlan?.(ref.id)}
                        onBlur={() => focusPlan?.()}
                        onPointerEnter={(event) => {
                          if (event.pointerType === "touch") return;
                          const svg = event.currentTarget.ownerSVGElement!;
                          const bounds = svg.getBoundingClientRect();
                          const x = ((event.clientX - bounds.left) / bounds.width) * 100;
                          const y = ((event.clientY - bounds.top) / bounds.height) * 100;
                          svg.style.setProperty("--plan-hover-origin", `${x}% ${y}%`);
                          focusPlan?.(ref.id);
                        }}
                        onPointerLeave={(event) => {
                          if (event.pointerType !== "touch") focusPlan?.();
                        }}
                        onClick={openUnit}
                        onKeyDown={(event) => {
                          if (event.key !== "Enter" && event.key !== " ") return;
                          event.preventDefault();
                          openUnit();
                        }}
                      />
                    );
                  })}
                </g>
              </svg>
            )}
          </div>
        </div>
      </div>
      <div className={s.sheetFooter}>
        <span className={s.caption}>
          <i />
          {iso ? "Select a room to explore in 360°" : "Client reference drawing"}
        </span>
        <div className={s.tools}>
          <button
            aria-label="Zoom out"
            aria-disabled={zoom === 1}
            onClick={() => setZoom(Math.max(1, Math.ceil(zoom * 2) / 2 - 0.5))}
          >
            <Icon name="minus" size={16} />
          </button>
          <button aria-label="Fit drawing" onClick={() => setZoom(1)}>
            {Math.round(zoom * 100)}%
          </button>
          <button
            aria-label="Zoom in"
            aria-disabled={zoom === 3}
            onClick={() => setZoom(Math.min(3, Math.floor(zoom * 2) / 2 + 0.5))}
          >
            <Icon name="plus" size={16} />
          </button>
          <button
            data-close-expanded={enlarged || undefined}
            aria-label={enlarged ? "Close expanded plan" : "Expand plan"}
            onClick={expand}
          >
            <Icon name={enlarged ? "close" : "expand"} size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
