import {
  ArrowRight,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Factory,
  Hammer,
  KeyRound,
  Store,
  Utensils,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { roles } from "@/lib/firmadeal-taxonomy";
import { CATEGORIES } from "@/lib/types";

type Option = [string, LucideIcon, string];
const businesses: Option[] = [
  ["Handwerk", Hammer, "Werkstatt, Bau und Montage"],
  ["Gastronomie", Utensils, "Restaurant, Café und Bar"],
  ["Einzelhandel", Store, "Laden und Fachgeschäft"],
  ["Produktion", Factory, "Fertigung und Industrie"],
];
const buyers: [keyof typeof roles, LucideIcon, string][] = [
  ["operator", UserRound, "Den Betrieb selbst führen"],
  ["strategic", BriefcaseBusiness, "Die eigene Firma erweitern"],
  ["investor", ChartNoAxesCombined, "Eine Beteiligung erwerben"],
  ["lease", KeyRound, "Den Betrieb gegen Pacht führen"],
];

export default function FirstChoice({
  buyer = false,
  choose,
}: {
  buyer?: boolean;
  choose: (value: string) => void;
}) {
  return (
    <div className="fd-first-choices" data-clarity-mask="true">
      {(buyer ? buyers : businesses).map(([key, Icon, hint]) => (
        <button key={key} type="button" onClick={() => choose(key)}>
          <span>
            <Icon size={24} strokeWidth={1.6} aria-hidden="true" />
          </span>
          <strong>{buyer ? roles[key as keyof typeof roles] : key}</strong>
          <small>{hint}</small>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      ))}
      {!buyer && (
        <select
          aria-label="Branche"
          name="Branche"
          value=""
          onChange={(event) => choose(event.target.value)}
        >
          <option disabled value="">
            Alle Branchen anzeigen
          </option>
          {CATEGORIES.map((sector) => (
            <option key={sector}>{sector}</option>
          ))}
        </select>
      )}
    </div>
  );
}
