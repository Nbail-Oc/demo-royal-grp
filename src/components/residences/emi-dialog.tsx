"use client";
import { useEffect, useRef, useState } from "react";
import { money, type Item } from "../../data/residences";
import { estimate, financingDefaults } from "./finance";
import { Icon } from "./icon";
import s from "./residences.module.css";

function field(
  label: string,
  value: string,
  change: (value: string) => void,
  max?: number,
  placeholder?: string,
) {
  return (
    <label className={s.field}>
      {label}
      <input
        type="number"
        min="0"
        step="any"
        max={max}
        placeholder={placeholder}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}
export function EmiDialog({
  units,
  close,
}: {
  units: Item[];
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [prices, setPrices] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      units.map((u) => [u.id, u.flat?.price?.toString() ?? ""]),
    ),
  );
  const [includeCharges, setIncludeCharges] = useState<Record<string, boolean>>(
    {},
  );
  const chargeTotal = (u: Item) =>
    (u.flat?.charges ?? []).reduce((sum, charge) => sum + charge.amount, 0);
  const [rate, setRate] = useState(String(financingDefaults.rate));
  const [years, setYears] = useState(String(financingDefaults.years));
  const [down, setDown] = useState(String(financingDefaults.downPercent));
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const model = (u: Item) =>
    estimate(
      Number(prices[u.id]),
      down.trim() ? Number(down) : NaN,
      rate.trim() ? Number(rate) : NaN,
      years.trim() ? Number(years) : NaN,
    );
  return (
    <dialog
      ref={dialog}
      className={`${s.modal} ${s.emiModal}`}
      aria-labelledby="emi-title"
      onClose={close}
    >
      <div className={s.modalHead}>
        <span className={s.eyebrow}>Financing estimate</span>
        <button
          className={s.iconButton}
          aria-label="Close estimator"
          onClick={() => dialog.current?.close()}
        >
          <Icon name="close" />
        </button>
      </div>
      <h2 id="emi-title">Estimate EMI</h2>
      <p>
        {units.length === 1
          ? units[0].title + " · Tower B"
          : "Compare monthly payments using the same loan terms."}
      </p>
      <div className={s.emiWorkspace}>
        <div>
          <div className={s.fields}>
            {units.map((u) => (
              <div key={u.id}>
                {field(
                  u.title +
                    (u.flat?.price === undefined
                      ? " · Your estimated price (₹)"
                      : " · Property price (₹)"),
                  prices[u.id],
                  (v) => setPrices({ ...prices, [u.id]: v }),
                  undefined,
                  "Enter amount in rupees",
                )}
              </div>
            ))}
            {field("Down payment (%)", down, setDown, 100)}
            {units.length === 1 &&
              Number(prices[units[0].id]) > 0 &&
              field(
                "Down payment (₹)",
                down === ""
                  ? ""
                  : String(
                      Math.round(
                        (Number(prices[units[0].id]) * Number(down)) / 100,
                      ),
                    ),
                (v) =>
                  setDown(
                    v === ""
                      ? ""
                      : String((Number(v) / Number(prices[units[0].id])) * 100),
                  ),
              )}
            {field("Annual interest (%)", rate, setRate, 100)}
            {field("Tenure (years)", years, setYears, 50)}
          </div>
          <div
            className={s.tenureOptions}
            role="group"
            aria-label="Common loan tenures"
          >
            {[10, 15, 20, 25, 30].map((term) => (
              <button
                key={term}
                type="button"
                aria-pressed={Number(years) === term}
                onClick={() => setYears(String(term))}
              >
                {term} yr
              </button>
            ))}
          </div>
          {units
            .filter((u) => u.flat?.charges?.length)
            .map((u) => (
              <label key={u.id} className={s.chargeChoice}>
                <input
                  type="checkbox"
                  checked={!!includeCharges[u.id]}
                  onChange={(e) =>
                    setIncludeCharges({
                      ...includeCharges,
                      [u.id]: e.target.checked,
                    })
                  }
                />
                Include {u.title}’s documented charges of{" "}
                {money(chargeTotal(u))} in upfront costs
              </label>
            ))}
        </div>
        <div className={s.emiResults}>
          {units.map((u) => {
            const v = model(u);
            return (
              <section key={u.id} className={s.estimate} aria-live="polite">
                <small>{u.title} · Monthly EMI</small>
                <strong>{v ? money(v.emi) : "—"}</strong>
                {v ? (
                  <>
                    <div className={s.breakdown} aria-hidden="true">
                      <i
                        style={{
                          width:
                            (v.total ? (v.principal / v.total) * 100 : 0) + "%",
                        }}
                      />
                    </div>
                    <div className={s.breakdownLegend}>
                      <span>Loan principal</span>
                      <span>Interest</span>
                    </div>
                    <dl>
                      {Object.entries({
                        "Loan principal": v.principal,
                        "Total interest": v.interest,
                        "Loan repayment": v.total,
                        "Upfront down payment": v.upfront,
                        ...(includeCharges[u.id]
                          ? {
                              "Upfront including charges":
                                v.upfront + chargeTotal(u),
                            }
                          : {}),
                      }).map(([k, val]) => (
                        <div key={k}>
                          <dt>{k}</dt>
                          <dd>{money(val)}</dd>
                        </div>
                      ))}
                    </dl>
                  </>
                ) : (
                  <p>
                    {!prices[u.id]?.trim()
                      ? "Enter a property price to see the monthly payment."
                      : "Check the price and loan terms. Tenure must be one month to 50 years."}
                  </p>
                )}
              </section>
            );
          })}
        </div>
      </div>
      <p className={s.small}>
        Illustrative financing assumptions. This calculation is an estimate, not
        a lender offer.
      </p>
    </dialog>
  );
}
