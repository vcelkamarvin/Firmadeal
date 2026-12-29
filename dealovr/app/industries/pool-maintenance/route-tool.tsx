"use client";
import { useState } from "react";
import { usd } from "../../../core/data";
import { poolRoute } from "../../../core/pool-route";
import { draftFrom } from "../../seller";
import { useUser } from "../../state";
import { track } from "../../analytics";

const example = ["80", "160", "95", "12"];
const fields = [
  "Active pools",
  "Monthly fee per pool ($)",
  "Monthly costs per pool ($)",
  "Drive minutes per stop",
];
export function RouteTool() {
  const [inputs, setInputs] = useState(example);
  const [price, setPrice] = useState("");
  const { ready, data, saveBeforeNavigation } = useUser();
  const [count, fee, costs, minutes] = inputs.map(Number);
  const result = inputs.every(Boolean)
    ? poolRoute(count, fee, costs, minutes)
    : null;
  return (
    <div className="igCalc poolCalc">
      <div className="between">
        <b>Weekly service route</b>
        <button
          type="button"
          className="link"
          onClick={() => setInputs(example)}
        >
          Reset example
        </button>
      </div>
      <div className="poolGrid">
        {fields.map((field, i) => (
          <label key={field}>
            {field}
            <input
              inputMode="numeric"
              value={inputs[i]}
              onChange={(e) => {
                const v = e.target.value.replace(/[$,\s]/g, "");
                if (/^\d{0,6}$/.test(v))
                  setInputs(inputs.map((x, j) => (j === i ? v : x)));
              }}
            />
          </label>
        ))}
      </div>
      <div aria-live="polite">
        {result ? (
          <>
            <small>Monthly recurring revenue</small>
            <strong>{usd(result.monthly)}</strong>
            <div className="poolRows">
              <div>
                Annual service revenue <b>{usd(result.annual)}</b>
              </div>
              <div>
                Monthly revenue less direct costs{" "}
                <b>{usd(result.contribution)}</b>
              </div>
              <div>
                Weekly drive time{" "}
                <b>
                  {result.weeklyDriveHours.toLocaleString("en-US", {
                    maximumFractionDigits: 1,
                  })}{" "}
                  hrs
                </b>
              </div>
            </div>
          </>
        ) : (
          <p role="alert">
            Use 1–100,000 pools, a positive fee, costs up to $100,000 and up to
            1,440 minutes per stop.
          </p>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!ready || !Number(price)) return;
          if (
            data.draft.step &&
            !confirm(
              "Replace your saved draft and photos with this new draft? Cancel to keep your existing listing.",
            )
          )
            return;
          if (
            !saveBeforeNavigation({
              draft: draftFrom({
                industry: "Pool maintenance",
                priceMode: "manual",
                price: String(Number(price)),
              }),
              photos: [],
            })
          )
            return;
          track("listing_draft_started");
          window.location.assign("/create-listing");
        }}
      >
        <label>
          Your asking price ($)
          <input
            inputMode="numeric"
            value={price}
            placeholder="Set your own price"
            required
            onChange={(e) => {
              const v = e.target.value.replace(/[$,\s]/g, "");
              if (/^\d{0,11}$/.test(v)) setPrice(v);
            }}
          />
        </label>
        <button className="primary" disabled={!ready || !Number(price)}>
          Create my private draft →
        </button>
        <small>Only your asking price and industry carry over.</small>
      </form>
    </div>
  );
}
