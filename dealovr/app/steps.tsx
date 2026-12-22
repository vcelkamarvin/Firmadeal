"use client";

import { useState } from "react";
import {
  Car,
  Coffee,
  Cross,
  DollarSign,
  Factory,
  Fan,
  Hammer,
  Heart,
  Leaf,
  Monitor,
  Package,
  Scale,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  Utensils,
  WashingMachine,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import "./steps.css";

const green = "#164c3a",
  cream = "#fff5e0",
  gold = "#ecb05a";
type Style = { sign: LucideIcon; accent: string; garage?: boolean };
function design(name: string): Style {
  const match = (re: RegExp) => re.test(name);
  if (match(/coffee|cafe/i)) return { sign: Coffee, accent: green };
  if (match(/laund/i)) return { sign: WashingMachine, accent: "#216a83" };
  if (match(/clean/i)) return { sign: Sparkles, accent: "#31747a" };
  if (match(/landscap|lawn/i)) return { sign: Leaf, accent: "#537749" };
  if (match(/hvac/i)) return { sign: Fan, accent: "#506979", garage: true };
  if (match(/auto|car wash/i))
    return { sign: Car, accent: "#874833", garage: true };
  if (match(/construction|roof|painting/i))
    return { sign: Hammer, accent: "#845329", garage: true };
  if (match(/manufacturing|fabrication/i))
    return { sign: Factory, accent: "#535e6e", garage: true };
  if (match(/restaurants?|baker/i))
    return { sign: Utensils, accent: "#a44830" };
  if (match(/retail/i)) return { sign: ShoppingBag, accent: "#875b45" };
  if (match(/health|dental/i)) return { sign: Cross, accent: "#1e7466" };
  if (match(/technology|software/i))
    return { sign: Monitor, accent: "#3d5973" };
  if (match(/e-commerce/i))
    return { sign: Package, accent: "#946435", garage: true };
  if (match(/transport|logistics/i))
    return { sign: Truck, accent: "#245750", garage: true };
  if (match(/home|plumbing/i))
    return { sign: Wrench, accent: "#48584d", garage: true };
  return { sign: Store, accent: green };
}

function Tree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse rx="15" ry="4" fill="#534631" opacity=".16" />
      <path d="M-9-13H9L7 0Q0 3-7 0Z" fill="#b86540" />
      <path d="M-8-12H2L1 1L-6 0Z" fill="#dc9160" />
      <ellipse cy="-13" rx="9" ry="3" fill="#884e32" />
      <path d="M0-12V-34" stroke="#75543c" strokeWidth="3" />
      <ellipse cy="-38" rx="15" ry="19" fill="#396643" />
      <ellipse cx="-4" cy="-42" rx="13" ry="16" fill="#6a9054" />
      <ellipse cx="-9" cy="-45" rx="8" ry="10" fill="#91ab66" />
      <circle cx="7" cy="-43" r="8" fill="#547d45" />
    </g>
  );
}

function Foreground({ sign, accent }: Style) {
  if ([Truck, Sparkles, Car, Wrench].includes(sign)) {
    const body = sign === Car ? "#d28a43" : "#f7f2e7";
    return (
      <g transform="translate(22 106)">
        <path d="M-5 35L16 25L91 42L71 53Z" fill="#624e44" opacity=".18" />
        <path d="M0 22L10 19L18 6L34 0L87 12V39L69 48L0 33Z" fill="#aeada1" />
        <path d="M0 22L10 19L18 6L70 18V47L0 32Z" fill={body} />
        <path d="M18 6L34 0L87 12L70 20Z" fill={cream} />
        <path d="M14 19L19 9L29 11V23Z" fill="#3c5455" />
        {sign === Car && <path d="M34 12L64 19V31L34 24Z" fill="#3c5455" />}
        <path d="M0 27L70 42V47L0 32Z" fill={accent} />
        <path d="M3 23L8 24V28L3 27Z" fill={gold} />
        {[14, 56].map((x) => (
          <g key={x} transform={"translate(" + x + " " + (31 + x * 0.22) + ")"}>
            <circle r="7" fill="#303736" />
            <circle r="3" fill="#a2aaa4" />
          </g>
        ))}
        {sign !== Car && (
          <path d="M38 20L61 25M38 25L53 28" stroke={accent} strokeWidth="2" />
        )}
      </g>
    );
  }
  if (sign === Fan)
    return (
      <g transform="translate(41 97)">
        <path d="M0 0L15-7L59 3V37L44 45L0 35Z" fill="#909996" />
        <path d="M0 0L15-7L59 3L44 10Z" fill="#fffdf3" />
        <g transform="skewY(13)">
          <rect width="44" height="35" fill="#dedfd6" />
          <Fan x={4} y={3} size={29} color={accent} />
          <path
            d="M35 6H41M35 10H41M35 14H41M35 18H41M35 22H41"
            stroke={accent}
          />
        </g>
      </g>
    );
  if (sign === Package || sign === Hammer)
    return (
      <>
        {[
          [57, 112],
          [78, 120],
          [58, 93],
        ].map(([x, y]) => (
          <g key={x} transform={"translate(" + x + " " + y + ")"}>
            <path d="M0 0L12-6L35 0V19L23 25L0 19Z" fill="#a67343" />
            <path d="M0 0L12-6L35 0L23 6Z" fill="#f3cd92" />
            <path d="M0 0L23 6V25L0 19Z" fill="#dba465" />
            <path
              d="M23-3L11 3V11"
              stroke={cream}
              strokeWidth="4"
              fill="none"
            />
          </g>
        ))}
      </>
    );
  if (sign === Leaf)
    return (
      <>
        <Tree x={68} y={140} scale={0.65} />
        <Tree x={87} y={144} scale={0.53} />
        <Tree x={104} y={147} scale={0.44} />
      </>
    );
  if (sign === Utensils)
    return (
      <g transform="translate(82 140)">
        <ellipse rx="20" ry="5" fill="#44352d" opacity=".2" />
        <path d="M0 0V-56" stroke="#76604b" strokeWidth="3" />
        <ellipse cy="-19" rx="18" ry="6" fill={cream} />
        <path d="M-30-40L0-56L30-40L19-34H-19Z" fill={accent} />
        <path d="M-30-40L0-56L-19-34ZM0-56L19-34H0Z" fill={cream} />
      </g>
    );
  return null;
}

function Building({ industry }: { industry: string }) {
  const { sign: Sign, accent, garage } = design(industry);
  return (
    <>
      <path d="M13 136L97 95L250 132L166 173Z" fill="#70624f" opacity=".14" />
      <path d="M17 130L164 166L241 129V134L164 171L17 135Z" fill="#b5ac99" />
      <path d="M17 130L94 93L241 129L164 166Z" fill="#e1d9c8" />
      <path d="M41 126L161 155L225 124L102 96Z" fill="#a29c87" opacity=".55" />
      <g transform="matrix(1 -.48 0 1 165 76.8)">
        <rect width="58" height="78" fill={garage ? "#a09d8f" : "#a86246"} />
        <path d="M0 0H58V8H0ZM0 72H58V78H0Z" fill="#523b2a" opacity=".3" />
        {[8, 32].map((x) => (
          <g key={x} transform={"translate(" + x + " 21)"}>
            <rect width="18" height="29" fill="#594334" />
            <rect x="2" y="2" width="15" height="26" fill="#557475" />
            <path d="M2 25L17 7V14L6 28H2Z" fill="#7f9d99" />
            <path d="M9 2V29M2 10H17" stroke="#3b4139" />
            <rect x="-1" y="29" width="20" height="3" fill="#d0ba95" />
          </g>
        ))}
        <path d="M54 1V76" stroke="#624e44" strokeWidth="2" />
      </g>
      <g transform="matrix(1 .24 0 1 45 48)">
        <rect width="120" height="78" fill={garage ? "#dbd5c6" : "#dc8f65"} />
        <path d="M0 7H120V12H0Z" fill="#463525" opacity=".15" />
        <path
          d="M2 16h10m4-4h14m-12 8h14m51-7h9m8 7h15m-5-7h8M1 43h8M113 53h6M2 65h10m94 2h13"
          stroke="#fce2bc"
          opacity=".45"
          strokeWidth="2.5"
        />
        <rect x="8" y="24" width="104" height="54" fill={accent} />
        <rect x="13" y="33" width="65" height="37" fill="#273f40" />
        <rect x="84" y="33" width="23" height="45" fill="#293d38" />
        <rect x="86" y="35" width="19" height="32" fill="#78928b" />
        <path d="M86 50L105 35V42L86 57Z" fill="#a2b3a5" />
        <path d="M88 59V65" stroke="#efbb74" strokeWidth="2" />
        <path d="M12 71H80" stroke="#efd6ad" strokeWidth="2" />
        {garage ? (
          <g>
            <rect x="16" y="36" width="59" height="42" fill="#b1b8b2" />
            <path
              d="M16 40H75M16 46H75M16 53H75M16 60H75M16 67H75M16 74H75"
              stroke="#8a938c"
            />
            {[20, 34, 48, 62].map((x) => (
              <rect key={x} x={x} y="47" width="10" height="5" fill="#42575c" />
            ))}
          </g>
        ) : (
          <g>
            <rect x="15" y="39" width="61" height="29" fill="#789893" />
            <rect x="15" y="57" width="61" height="11" fill="#885b3a" />
            <rect x="15" y="56" width="61" height="3" fill="#d0a266" />
            {[25, 45, 65].map((x) => (
              <g key={x}>
                <path d={`M${x} 39v9`} stroke="#5d503b" />
                <path d={`M${x} 46l5 4h-10z`} fill="#ffdb8d" />
                <circle cx={x} cy="51" r="1.5" fill={cream} />
              </g>
            ))}
            <path
              d="M15 61L39 39H50L19 68H15ZM49 68L76 42V53L61 68Z"
              fill="white"
              opacity=".19"
            />
            <path d="M34 38V70M55 38V70" stroke={accent} strokeWidth="2.5" />
          </g>
        )}
        <path d="M9 29H112V46H9Z" fill="#1c2b21" opacity=".22" />
        <path d="M112 24V35L103 43V36Z" fill={accent} />
        {Array.from({ length: 11 }, (_, i) => (
          <g key={i} transform={"translate(" + (9 + i * 9.4) + " 24)"}>
            <path
              d="M0 0H9.55L.55 12V16Q-4 19-9 16V12Z"
              fill={i % 2 && !garage ? cream : accent}
            />
            <path d="M-9 12H.5V16Q-4 19-9 16Z" opacity=".15" />
          </g>
        ))}
        <rect
          x="39"
          y="5"
          width="42"
          height="21"
          rx="2"
          fill="#603d2c"
          opacity=".5"
        />
        <rect x="38" y="3" width="42" height="21" rx="2" fill={accent} />
        <Sign x={50} y={4} size={18} color={cream} />
      </g>
      <path d="M42 43L165 72L226 43V50L165 79L42 50Z" fill="#d5c6aa" />
      <path d="M165 72L226 43V50L165 79Z" fill="#aa9b84" />
      <path d="M42 43L103 14L226 43L165 72Z" fill="#f3e8ce" />
      <path d="M55 42L103 20L213 45L165 66Z" fill="#a5a395" />
      <path d="M55 42L103 20L213 45L202 49L104 26L66 45Z" fill="#827e70" />
      <path d="M126 43v-9l13-6 22 5v10l-13 6z" fill="#727976" />
      <path d="M126 34l22 5v10l-22-6z" fill="#c6c7bb" />
      <path d="M126 34l13-6 22 5-13 6Z" fill="#e7e4d8" />
      <ellipse cx="144" cy="33" rx="8" ry="2.7" fill="#96988d" />
      <Tree x={40} y={132} scale={industry === "Landscaping" ? 1.25 : 0.82} />
      <Tree x={221} y={132} scale={industry === "Landscaping" ? 1.35 : 1} />
      <Foreground sign={Sign} accent={accent} />
    </>
  );
}

function Person({
  x,
  y,
  flip = false,
}: {
  x: number;
  y: number;
  flip?: boolean;
}) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}
      strokeLinecap="round"
    >
      <ellipse rx="16" ry="4" fill="#363529" opacity=".2" />
      <path
        d="M-6-27L-7-2H-3M5-26L6-2H10"
        fill="none"
        stroke="#314047"
        strokeWidth="6"
      />
      <path
        d="M-11-25L-9-48Q0-54 9-48L11-25Z"
        fill={flip ? green : "#ce7a4e"}
      />
      <circle cy="-56" r="9" fill={flip ? "#a66546" : "#e7ac7b"} />
      <path d="M-8-49Q-16-67 1-67Q9-67 10-60L-1-59L-4-49Z" fill="#473f35" />
      <path
        d="M5-42L13-33L23-38"
        fill="none"
        stroke={flip ? "#397a5e" : "#f0a267"}
        strokeWidth="7"
      />
      <circle cx="23" cy="-38" r="3" fill={flip ? "#a66546" : "#e7ac7b"} />
    </g>
  );
}

function Prop({ kind }: { kind: string }) {
  const Icon =
    kind === "Saved"
      ? Heart
      : kind === "Compare"
        ? Scale
        : kind === "Search"
          ? Search
          : DollarSign;
  if (kind === "Matching")
    return (
      <>
        <Person x={159} y={166} />
        <Person x={211} y={165} flip />
      </>
    );
  if (kind === "Handover")
    return (
      <g transform="translate(203 77) rotate(34)">
        <path d="M-6 20V87H15V78H6V70H15V59H6V20Z" fill="#a7702a" />
        <path d="M-9 19V84H12V76H3V67H12V57H3V19Z" fill={gold} />
        <circle r="23" fill="#ac772e" />
        <circle cx="-2" cy="-3" r="23" fill="#f5c46e" />
        <circle cx="-3" cy="-7" r="8" fill="#9a6f38" />
        <circle cx="-3" cy="-5" r="7" fill={cream} />
        <path d="M-5 24V78" stroke="#ffe4a3" strokeWidth="3" />
      </g>
    );
  if (kind === "Documents")
    return (
      <g transform="translate(163 73) rotate(-9)">
        <rect
          x="8"
          y="5"
          width="57"
          height="77"
          rx="5"
          fill={green}
          transform="rotate(19 36 39)"
        />
        <rect width="57" height="77" rx="5" stroke="#c7bca6" fill="#fffdf7" />
        <rect x="8" y="9" width="41" height="28" rx="2" fill="#aecbc3" />
        <circle cx="37" cy="17" r="5" fill="#fff0b8" />
        <path d="M8 37L24 19L37 30L43 25L49 31V37Z" fill="#56816b" />
        <path d="M9 47H48M9 54H48M9 61H33" stroke="#8f9c95" strokeWidth="3" />
      </g>
    );
  return (
    <g transform="translate(195 114) rotate(18)">
      <path
        d="M-27-23L0-47L27-23V32Q27 38 21 38H-21Q-27 38-27 32Z"
        fill="#a47138"
      />
      <path
        d="M-29-26L-2-50L25-26V29Q25 35 19 35H-23Q-29 35-29 29Z"
        fill={gold}
      />
      <circle cx="-2" cy="-32" r="5" fill={cream} />
      <path
        d="M-2-32Q-50-67-36-89"
        fill="none"
        stroke="#8f7245"
        strokeWidth="3"
      />
      <Icon x={-23} y={-19} size={42} color="#493925" />
    </g>
  );
}
const props = [
  "Saved",
  "Compare",
  "Search",
  "Documents",
  "Financing",
  "Handover",
  "Matching",
];
export function IndustryArt({ industry }: { industry: string }) {
  const prop = props.includes(industry);
  return (
    <svg
      className="do-art"
      viewBox="0 0 260 180"
      aria-hidden="true"
      focusable="false"
    >
      <g transform={prop ? "translate(0 10) scale(.86)" : ""}>
        <Building industry={prop ? "Coffee shops" : industry} />
      </g>
      {prop && <Prop kind={industry} />}
    </svg>
  );
}

const sell = [
  [
    "Financing",
    "Estimate your sale price",
    "Start with your industry and what you earn in a year.",
    "/valuation",
  ],
  [
    "Documents",
    "Prepare a private draft",
    "Review the details and choose what buyers see.",
    "/create-listing",
  ],
  [
    "Matching",
    "Meet interested buyers",
    "Ask about their plans before sharing sensitive records.",
    "/dashboard/inquiries",
  ],
  [
    "Handover",
    "Plan the handoff",
    "Set terms and decide how to introduce the new owner to your team.",
    "/services",
  ],
];
const buy = [
  [
    "Search",
    "Find a business",
    "Start with an industry, a location or your budget.",
    "/businesses",
  ],
  [
    "Compare",
    "Check the numbers",
    "Compare earnings and estimate your monthly payments.",
    "/financing",
  ],
  [
    "Matching",
    "Talk to the owner",
    "Ask what a typical week looks like and why they’re selling.",
    "/dashboard/messages",
  ],
  [
    "Handover",
    "Prepare to take over",
    "Review records, arrange financing and plan closing with your advisors.",
    "/services",
  ],
];
const useSellerMiniatures = true;

function StepArt({ industry, photo }: { industry: string; photo?: string }) {
  const [unavailable, setUnavailable] = useState(false);
  if (!photo || unavailable) return <IndustryArt industry={industry} />;
  return (
    <img
      className="do-art"
      loading="lazy"
      alt=""
      src={photo}
      onError={() => setUnavailable(true)}
    />
  );
}

export function Steps({
  seller = false,
  valuationHref,
  draftHref,
}: {
  seller?: boolean;
  valuationHref?: string;
  draftHref?: string;
}) {
  return (
    <section
      className="do-steps"
      id={seller ? "selling-steps" : "buying-steps"}
    >
      <h2>How {seller ? "selling" : "buying"} works</h2>
      <ol>
        {(seller ? sell : buy).map(([industry, title, text, url], i) => (
          <li key={title}>
            <StepArt
              industry={industry}
              photo={
                seller && useSellerMiniatures ? `/steps-${i}.webp` : undefined
              }
            />
            <div>
              <h3>
                <span>0{i + 1}</span>{" "}
                <a
                  href={
                    seller && i === 0 && valuationHref
                      ? valuationHref
                      : seller && i === 1 && draftHref
                        ? draftHref
                        : url
                  }
                >
                  {title}
                </a>
              </h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
