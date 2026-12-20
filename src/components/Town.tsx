// Original silhouette, drawn from simple roof, workshop and window shapes.
export default function Town() {
  return (
    <svg
      className="nach-town"
      aria-hidden="true"
      viewBox="0 0 680 157"
      fill="none"
      stroke="#527360"
      strokeWidth="1.3"
      strokeLinejoin="round"
    >
      <defs>
        <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 5L5 0" strokeWidth=".65" />
        </pattern>
      </defs>
      <circle cx="513" cy="65" r="48" fill="#edddbb" stroke="none" />
      <path
        d="M6 135Q145 47 281 100T641 87L676 147H6"
        fill="#dde6dc"
        stroke="none"
      />
      <path d="M30 108Q170 63 251 107T505 95T660 112M3 148H679M446 42l7 4 7-4m-37 12 6 3 6-3M115 55l6 3 6-3" />
      <g fill="#f5f5ee">
        {[32, 62, 150, 257, 432, 572, 627, 651].map((x, i) => (
          <g
            key={x}
            transform={
              "translate(" + x + " 148) scale(" + (0.55 + (i % 3) * 0.21) + ")"
            }
          >
            <path d="M0 0V-20C-37-8-16-97 0-94S35-11 0-20" fill="#acc4af" />
            <path d="M0-68V-18M-11-53L0-41 9-57" />
          </g>
        ))}
        <path d="M292 148V49L308 6 325 49V148M292 49H325M308 6V0M304 104V87H313V104Z" />
        <circle cx="308" cy="65" r="8" />
        <path d="M308 59V65L313 67" />
        {[
          [80, 46, 76],
          [194, 65, 76],
          [330, 51, 87],
          [473, 37, 96],
        ].map(([x, h, w]) => (
          <g key={x} transform={"translate(" + x + " " + (148 - h) + ")"}>
            <path d={"M0 0L28 -31H" + w + "l24 31v" + h + "H0Z"} />
            <path
              d={"M28 -31L56 0H" + (w + 24) + "L" + w + " -31Z"}
              fill="url(#hatch)"
            />
            <path d={"M56 0v" + h + "M22 " + h + "v-26h12v26M25-5v-10h6v10Z"} />
            {[9, 39, 68, 83].map((t) => (
              <path key={t} d={"M" + t + " 8h6v11h-6Z"} fill="#789683" />
            ))}
          </g>
        ))}
        <path d="M376 148V114L409 94V114L442 94V114L475 94V148Z" />
        {[385, 415, 446].map((x) => (
          <path
            key={x}
            d={"M" + x + " 122h19v16h-19ZM" + (x + 9) + " 122v16"}
          />
        ))}
        <path d="M17 154H98M152 154H418M497 154H660" />
      </g>
    </svg>
  );
}
