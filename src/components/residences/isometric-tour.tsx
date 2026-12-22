"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import s from "./residences.module.css";

const rooms = [
  {
    id: "living",
    label: "Living & Dining",
    x: 451,
    y: 642,
    outline: "M185 571L348 500L418 543L504 539L670 709L472 874Z",
  },
  {
    id: "kitchen",
    label: "Kitchen",
    x: 400,
    y: 400,
    outline: "M208 324L365 253L553 447L514 498L416 543L250 395Z",
  },
  {
    id: "bedroom",
    label: "Bedroom",
    x: 545,
    y: 312,
    outline: "M369 249L503 173L713 351L583 475Z",
  },
  {
    id: "primary-bedroom",
    label: "Primary Bedroom",
    x: 721,
    y: 239,
    outline: "M510 164L685 58L944 279L738 411L715 353Z",
  },
  {
    id: "bathroom",
    label: "Common Bathroom",
    x: 615,
    y: 566,
    outline: "M510 545L607 489L732 614L643 664Z",
  },
  {
    id: "ensuite",
    label: "Primary Ensuite",
    x: 977,
    y: 361,
    outline: "M855 329L948 279L1071 398L975 455Z",
  },
  {
    id: "balcony",
    label: "Balcony",
    x: 221,
    y: 497,
    outline: "M85 477L245 393L353 493L178 577Z",
  },
] as const;

export function IsometricTour({ source }: { source: string }) {
  const params = useSearchParams();
  const [hovered, setHovered] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const selected = rooms.find((room) => room.id === (hovered ?? focused));
  const tour = "/tour/index.html?" + params.toString() + "#tower-b-06/";

  return (
    <>
      <svg
        className={s.floorPlan}
        viewBox="0 0 1200 900"
        role="group"
        aria-label="Interactive isometric plan for the Type 2 apartment"
      >
        <image href={source} width="1200" height="900" />
        {rooms.map(({ id, label, x, y, outline }) => (
          <a
            key={id}
            href={tour + id}
            aria-label={`Open ${label} 360° tour`}
            className={s.isoRoom}
            data-active={selected?.id === id}
            onPointerEnter={(event) => {
              if (event.pointerType !== "touch") setHovered(id);
            }}
            onPointerLeave={() => setHovered(undefined)}
            onFocus={() => setFocused(id)}
            onBlur={() => setFocused(undefined)}
          >
            <path d={outline} />
            <circle cx={x} cy={y} r="10" aria-hidden="true" />
          </a>
        ))}
      </svg>
      {selected && (
        <span
          className={s.isoLabel}
          style={{ left: selected.x / 12 + "%", top: selected.y / 9 + "%" }}
          aria-hidden="true"
        >
          {selected.label} <span>360°</span>
        </span>
      )}
    </>
  );
}
