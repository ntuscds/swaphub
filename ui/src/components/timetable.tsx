// An illustrative index exchange, rendered inline without image requests.
export function Timetable() {
  return (
    <svg aria-hidden="true" viewBox="0 0 360 220" className="w-full max-w-96 drop-shadow-xl/10">
      <g transform="rotate(-5 180 110)">
        <rect x="35" y="22" width="290" height="176" rx="18" className="fill-card stroke-border" />
        <path d="M35 62H325M35 107H325M35 152H325M93 62V198M151 62V198M209 62V198M267 62V198"
          className="stroke-border" fill="none" />
        {["Mon", "Tue", "Wed", "Thu", "Fri"].map((day, i) => (
          <text key={day} x={64 + i * 58} y="48" textAnchor="middle" fontSize="12" fontWeight="600" className="fill-muted-foreground">{day}</text>
        ))}
        <g className="fill-accent">
          <rect x="99" y="113" width="46" height="33" rx="6" />
          <rect x="215" y="68" width="46" height="33" rx="6" />
          <rect x="41" y="158" width="46" height="33" rx="6" />
          <rect x="273" y="113" width="46" height="33" rx="6" />
        </g>
        <rect x="15" y="67" width="122" height="40" rx="10" className="fill-primary" />
        <rect x="223" y="153" width="122" height="40" rx="10" className="fill-secondary-300" />
        <g fontSize="15" fontWeight="650" textAnchor="middle">
          <text x="76" y="92" fill="white">Index 101</text>
          <text x="284" y="178" className="fill-secondary-950">Index 102</text>
        </g>
        <circle cx="180" cy="129" r="29" className="fill-foreground" />
        <path d="M166 123h27l-7-7m7 19h-27l7 7" fill="none" className="stroke-background" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
