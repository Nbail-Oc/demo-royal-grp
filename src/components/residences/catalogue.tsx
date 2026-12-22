import { useRef } from "react";
import Image from "next/image";
import {
  describe,
  formatNumber,
  getCaption,
  getFloor,
  money,
  type Item,
} from "../../data/residences";
import { Icon } from "./icon";
import s from "./residences.module.css";
export type Actions = {
  saved: string[];
  compared: string[];
  save: (item: Item) => void;
  compare: (item: Item) => void;
  open: (item: Item) => void;
};
export function ItemActions({
  item,
  actions,
}: {
  item: Item;
  actions: Actions;
}) {
  const saved = actions.saved.includes(item.id),
    compared = actions.compared.includes(item.id);
  return (
    <div className={s.itemActions}>
      <button
        aria-pressed={saved}
        aria-label={`${saved ? "Unsave" : "Save"} ${item.title}`}
        onClick={() => actions.save(item)}
      >
        <Icon name={saved ? "check" : "save"} size={15} />
        {saved ? "Saved" : "Save"}
      </button>
      <button
        aria-pressed={compared}
        aria-label={`${compared ? "Remove from comparison" : "Compare"} ${item.title}`}
        onClick={() => actions.compare(item)}
      >
        <Icon name={compared ? "check" : "compare"} size={15} />
        {compared ? "Added" : "Compare"}
      </button>
    </div>
  );
}
type Props = {
  records: Item[];
  actions: Actions;
  params: URLSearchParams;
  change: (patch: Record<string, string | null>) => void;
  savedOnly: boolean;
  find: () => void;
  compareSelected: () => void;
  finance: (item: Item) => void;
};
export function Catalogue({
  records,
  actions,
  params,
  change,
  savedOnly,
  find,
  compareSelected,
  finance,
}: Props) {
  const get = (k: string) => params.get(k) ?? "";
  const keys = [
    "q",
    "bhk",
    "format",
    "tour",
    "bathrooms",
    "balconies",
    "status",
    "facing",
    "level",
    "minFloor",
    "maxFloor",
    "minPrice",
    "maxPrice",
    "minArea",
    "maxArea",
  ];
  const active = keys.filter((k) => get(k));
  const [hasPrice, hasArea, hasFloors] = [
    records.some((u) => u.flat?.price !== undefined),
    records.some((u) => u.flat?.carpetSqFt !== undefined),
    records.some((u) => u.flat),
  ];
  const statuses = records.flatMap((u) =>
    u.flat?.availability ? [u.flat.availability] : [],
  );
  const facings = records.flatMap((u) =>
    u.flat?.facing ? [u.flat.facing] : [],
  );
  const groups = [
    { key: "Floor", label: "Floor range", enabled: hasFloors },
    { key: "Price", label: "Budget (₹ lakh)", enabled: hasPrice },
    { key: "Area", label: "Carpet area (sq ft)", enabled: hasArea },
  ];
  const filterLabels: Record<string, string> = {
    minFloor: "Min. floor",
    maxFloor: "Max. floor",
    minPrice: "Min. budget (₹ lakh)",
    maxPrice: "Max. budget (₹ lakh)",
    minArea: "Min. area",
    maxArea: "Max. area",
  };
  const search = useRef<HTMLInputElement>(null);
  const reset = () => {
    search.current?.focus();
    change(Object.fromEntries(keys.concat("sort").map((k) => [k, null])));
  };
  const options = (
    key: string,
    all: string,
    values: string[],
    disabled = false,
  ) => (
    <select
      aria-label={all}
      value={get(key)}
      disabled={disabled}
      onChange={(e) => change({ [key]: e.target.value })}
    >
      <option value="">{all}</option>
      {[...new Set(values)].sort().map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
  function within(name: string, value: number | undefined) {
    const min = get("min" + name);
    const max = get("max" + name);
    return (
      (!min && !max) ||
      (value !== undefined &&
        (!min || value >= Number(min)) &&
        (!max || value <= Number(max)))
    );
  }
  const filtered = records
    .filter((u) => {
      const terms = [
        u.title,
        u.layout.type,
        describe(u),
        getCaption(u),
        u.layout.drawingLabel,
        u.flat?.facing,
        u.flat?.availability,
      ]
        .join(" ")
        .toLowerCase();
      const query = get("q").trim().toLowerCase();
      return (
        query.split(/\s+/).every((word) => terms.includes(word)) &&
        (!get("bhk") || get("bhk") === u.layout.bedrooms + " BHK") &&
        (!get("format") ||
          get("format") ===
            (u.layout.isometric ? "2D + isometric" : "2D only")) &&
        (!get("status") || get("status") === u.flat?.availability) &&
        (!get("facing") || get("facing") === u.flat?.facing) &&
        (!get("tour") || !!u.layout.isometric) &&
        (!get("bathrooms") ||
          get("bathrooms") === u.layout.bathrooms + " baths") &&
        (!get("balconies") ||
          get("balconies") ===
            u.layout.balconies +
              (u.layout.balconies === 1 ? " balcony" : " balconies")) &&
        (!get("level") ||
          get("level") === String(getFloor(u.flat?.floorId)?.number)) &&
        within("Floor", getFloor(u.flat?.floorId)?.number) &&
        within(
          "Price",
          u.flat?.price === undefined ? undefined : u.flat.price / 100000,
        ) &&
        within("Area", u.flat?.carpetSqFt)
      );
    })
    .sort((a, b) => {
      const sort = get("sort");
      if (sort === "beds")
        return (
          a.layout.bedrooms - b.layout.bedrooms ||
          a.title.localeCompare(b.title)
        );
      if (sort === "price")
        return (
          (a.flat?.price ?? Infinity) - (b.flat?.price ?? Infinity) ||
          a.title.localeCompare(b.title)
        );
      if (sort === "area")
        return (
          (b.flat?.carpetSqFt ?? -1) - (a.flat?.carpetSqFt ?? -1) ||
          a.title.localeCompare(b.title)
        );
      return a.title.localeCompare(b.title, undefined, { numeric: true });
    });
  if (savedOnly && !records.length)
    return (
      <section className={s.empty}>
        <Icon name="save" size={32} />
        <h2>Your saved collection is empty</h2>
        <p>Save a layout to revisit its plans and details on this device.</p>
        <button className={s.primary} onClick={find}>
          Find a Home <Icon name="arrow" />
        </button>
      </section>
    );
  return (
    <section className={s.catalogue}>
      <div className={s.filterbar}>
        <label className={s.search}>
          <Icon name="search" size={17} />
          <input
            ref={search}
            aria-label="Search residences and layouts"
            placeholder="Search layouts, bedrooms or type"
            value={get("q")}
            onChange={(e) => change({ q: e.target.value })}
          />
        </label>
        {options(
          "bhk",
          "All configurations",
          records.map((u) => u.layout.bedrooms + " BHK"),
        )}
        {records.some((u) => u.layout.isometric) && (
          <label className={s.tourFilter}>
            <input
              type="checkbox"
              checked={!!get("tour")}
              onChange={(e) => change({ tour: e.target.checked ? "1" : null })}
            />
            360° tour
          </label>
        )}
        <label className={s.sort}>
          Sort by{" "}
          <select
            aria-label="Sort results"
            value={get("sort")}
            onChange={(e) => change({ sort: e.target.value })}
          >
            <option value="">Identifier</option>
            <option value="beds">Bedrooms</option>
            {hasPrice && <option value="price">Price low to high</option>}
            {hasArea && <option value="area">Largest carpet area</option>}
          </select>
        </label>
      </div>
      {!savedOnly && (
        <details className={s.homeFilters}>
          <summary>
            <Icon name="filter" size={16} /> More filters
          </summary>
          <div className={s.advancedFields}>
            <label>
              Bathrooms{" "}
              {options(
                "bathrooms",
                "Any bathroom count",
                records.map((u) => u.layout.bathrooms + " baths"),
              )}
            </label>
            <label>
              Balconies{" "}
              {options(
                "balconies",
                "Any balcony count",
                records.map(
                  (u) =>
                    u.layout.balconies +
                    (u.layout.balconies === 1 ? " balcony" : " balconies"),
                ),
              )}
            </label>
            <label>
              Facing {options("facing", "Any facing", facings, !facings.length)}
            </label>
            <label>
              Availability{" "}
              {options("status", "Any status", statuses, !statuses.length)}
            </label>
            {groups.map(({ key, label, enabled }) => (
              <fieldset key={key} disabled={!enabled}>
                <legend>{label}</legend>
                {["min", "max"].map((bound) => (
                  <input
                    key={bound}
                    type="number"
                    min="0"
                    step="any"
                    aria-label={`${bound === "min" ? "Minimum" : "Maximum"} ${label.toLowerCase()}`}
                    placeholder={bound === "min" ? "Min" : "Max"}
                    value={get(bound + key)}
                    onChange={(e) => change({ [bound + key]: e.target.value })}
                  />
                ))}
              </fieldset>
            ))}
          </div>
          {groups.some(({ enabled }) => !enabled) ||
          !statuses.length ||
          !facings.length ? (
            <p>Greyed-out filters need published flat details.</p>
          ) : null}
        </details>
      )}
      <div className={s.resultLine}>
        <strong aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "result" : "results"}
        </strong>
        {active.map((k) => (
          <button
            key={k}
            aria-label={"Remove filter " + get(k)}
            onClick={() => {
              search.current?.focus();
              change({ [k]: null });
            }}
          >
            {k === "tour"
              ? "360° tour"
              : filterLabels[k]
                ? filterLabels[k] + " " + get(k)
                : get(k)}{" "}
            ×
          </button>
        ))}
        {(!!active.length || get("sort")) && (
          <button onClick={reset}>Reset all</button>
        )}
      </div>
      {filtered.length ? (
        <div className={s.cards}>
          {filtered.map((u) => (
            <article key={u.id} className={s.card}>
              <button
                className={s.cardImage}
                onClick={() => actions.open(u)}
                aria-label={"View " + u.title}
              >
                <Image src={u.layout.plan} alt="" fill unoptimized />
              </button>
              <div className={s.cardBody}>
                <small className={s.eyebrow}>{getCaption(u)}</small>
                <div className={s.rowTitle}>
                  <button onClick={() => actions.open(u)}>{u.title}</button>
                  <span>{u.layout.bedrooms} BHK</span>
                </div>
                <p>
                  {[
                    "Tower B",
                    u.layout.type,
                    u.layout.bathrooms + " baths",
                    u.flat?.carpetSqFt !== undefined &&
                      formatNumber(u.flat.carpetSqFt) + " sq ft carpet",
                    u.flat?.price !== undefined && money(u.flat.price),
                    u.layout.isometric && "Interactive 360° tour",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <ItemActions item={u} actions={actions} />
                <button className={s.cardFinance} onClick={() => finance(u)}>
                  <Icon name="calc" size={15} /> Estimate EMI
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className={s.empty}>
          <h2>No matching layouts</h2>
          <p>Clear a filter or try another search.</p>
          <button className={s.primary} onClick={reset}>
            Reset all
          </button>
        </div>
      )}
      {actions.compared.length > 0 && (
        <aside className={s.compareTray} aria-label="Selected for comparison">
          <span>
            {actions.compared.length === 1
              ? "1 selected · choose one more"
              : `${actions.compared.length} layouts selected`}
          </span>
          <button className={s.primary} onClick={compareSelected}>
            Compare plans <Icon name="arrow" />
          </button>
        </aside>
      )}
    </section>
  );
}
