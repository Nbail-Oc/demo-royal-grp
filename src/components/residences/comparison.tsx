import { useState } from "react";
import Image from "next/image";
import {
  formatNumber,
  getCaption,
  getFloor,
  money,
  type Item,
} from "../../data/residences";
import { ItemActions, type Actions } from "./catalogue";
import { Icon } from "./icon";
import s from "./residences.module.css";

export function Comparison({
  units,
  actions,
  find,
  share,
  finance,
}: {
  units: Item[];
  actions: Actions;
  find: () => void;
  share: () => void;
  finance: () => void;
}) {
  const [differences, setDifferences] = useState(false);
  if (units.length < 2)
    return (
      <section className={s.empty}>
        <Icon name="compare" size={32} />
        <h2>
          {units.length ? "Choose one more layout" : "Start a comparison"}
        </h2>
        <p>
          Select two to five layouts to compare their plans and specifications.
        </p>
        {units.map((u) => (
          <button key={u.id} onClick={() => actions.compare(u)}>
            {u.title} ×
          </button>
        ))}
        <button className={s.primary} onClick={find}>
          Choose layouts <Icon name="arrow" />
        </button>
      </section>
    );
  const groups: { title: string; rows: [string, (u: Item) => string][] }[] = [
    {
      title: "Overview",
      rows: [
        ["Tower", () => "Tower B"],
        ["Configuration", (u) => u.layout.bedrooms + " BHK"],
        ["Bathrooms", (u) => String(u.layout.bathrooms)],
        ["Balconies", (u) => String(u.layout.balconies)],
        [
          "Floor",
          (u) =>
            u.flat ? String(getFloor(u.flat.floorId)?.number) : "Unassigned",
        ],
        ["Availability", (u) => u.flat?.availability ?? "Unconfirmed"],
      ],
    },
    {
      title: "Plan & space",
      rows: [
        ["Drawing label¹", (u) => formatNumber(u.layout.drawingLabel)],
        [
          "Carpet area",
          (u) =>
            u.flat?.carpetSqFt !== undefined
              ? formatNumber(u.flat.carpetSqFt) + " sq ft"
              : "Unconfirmed",
        ],
        [
          "Plan views",
          (u) => (u.layout.isometric ? "2D, isometric & 360°" : "2D plan"),
        ],
        ...Array.from(
          new Set(
            units.flatMap((u) => (u.layout.rooms ?? []).map(([name]) => name)),
          ),
        ).map((name): [string, (u: Item) => string] => [
          name,
          (u) =>
            u.layout.rooms?.find(([room]) => room === name)?.[1] ??
            "Unconfirmed",
        ]),
      ],
    },
    {
      title: "Price & location",
      rows: [
        [
          "Base price",
          (u) =>
            u.flat?.price !== undefined ? money(u.flat.price) : "Unconfirmed",
        ],
        [
          "Charges",
          (u) =>
            u.flat?.charges
              ?.map((c) => c.name + " " + money(c.amount))
              .join(", ") || "Unconfirmed",
        ],
        ...(units.some(
          (u) => u.flat?.price !== undefined && u.flat.charges !== undefined,
        )
          ? [
              [
                "Price + documented charges",
                (u: Item) =>
                  u.flat?.price !== undefined && u.flat.charges !== undefined
                    ? money(
                        u.flat.price +
                          u.flat.charges.reduce((sum, c) => sum + c.amount, 0),
                      )
              : "Unconfirmed",
              ] as [string, (u: Item) => string],
            ]
          : []),
        ["Facing", (u) => u.flat?.facing ?? "Unconfirmed"],
      ],
    },
  ];
  return (
    <section className={s.comparison}>
      <div className={s.compareBar}>
        <label>
          <input
            type="checkbox"
            checked={differences}
            onChange={(e) => setDifferences(e.target.checked)}
          />{" "}
          Show differences only
        </label>
        {units.length < 5 && <button onClick={find}>Add layouts</button>}
        <button onClick={finance}>
          <Icon name="calc" size={16} /> Estimate EMI
        </button>
        <button onClick={share}>
          <Icon name="share" size={16} /> Share comparison
        </button>
      </div>
      <div
        className={s.tableWrap}
        tabIndex={0}
        aria-label="Scrollable residence comparison"
      >
        <table style={{ minWidth: 125 + units.length * 190 }}>
          <colgroup>
            <col className={s.compareLabels} />
            {units.map((u) => <col key={u.id} />)}
          </colgroup>
          <thead>
            <tr>
              <th scope="col">Compare {units.length} layouts</th>
              {units.map((u) => (
                <th key={u.id} scope="col">
                  <button onClick={() => actions.open(u)}>{u.title} ↗</button>
                  <small>{u.layout.bedrooms} BHK · {getCaption(u)}</small>
                  <button className={s.removeColumn} onClick={() => actions.compare(u)} aria-label={`Remove ${u.title}`}>
                    <Icon name="close" size={14} />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className={s.comparePlans}>
              <th scope="row">2D plan</th>
              {units.map((u) => (
                <td key={u.id}>
                  <button
                    className={s.tableImage}
                    onClick={() => actions.open(u)}
                    aria-label={"Open plan for " + u.title}
                  >
                    <Image
                      src={u.layout.plan}
                      alt=""
                      width={140}
                      height={86}
                      unoptimized
                    />
                  </button>
                </td>
              ))}
            </tr>
            {groups.map((group) => {
              const rows = group.rows.filter(
                ([, read]) => {
                  const values = units.map(read);
                  return values.some((value) => value !== "Unconfirmed" && value !== "Unassigned") &&
                    (!differences || new Set(values).size > 1);
                },
              );
              return (
                rows.length > 0 && (
                  <Group
                    key={group.title}
                    name={group.title}
                    rows={rows}
                    units={units}
                  />
                )
              );
            })}
            <tr>
              <th scope="row">Collection</th>
              {units.map((u) => (
                <td key={u.id}>
                  <ItemActions item={u} actions={actions} />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className={s.small}>
        ¹ The client’s drawing label. Carpet area, price and availability appear as they are published.
      </p>
    </section>
  );
}
function Group({
  name,
  rows,
  units,
}: {
  name: string;
  rows: [string, (u: Item) => string][];
  units: Item[];
}) {
  return (
    <>
      <tr className={s.group}>
        <th colSpan={units.length + 1}>{name}</th>
      </tr>
      {rows.map(([key, value]) => (
        <tr key={key} data-different={new Set(units.map(value)).size > 1}>
          <th scope="row">{key}</th>
          {units.map((u) => (
            <td key={u.id}>{value(u)}</td>
          ))}
        </tr>
      ))}
    </>
  );
}
