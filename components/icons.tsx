import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function baseProps(size = 20, className?: string): SVGProps<SVGSVGElement> {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "square",
    strokeLinejoin: "miter",
    "aria-hidden": true,
    className,
  };
}

export function RadarReticleIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </svg>
  );
}

export function MapIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z" />
      <path d="M9 4v14M15 6v14" />
    </svg>
  );
}

export function ScanInsectIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4" />
      <ellipse cx="12" cy="13" rx="3" ry="4.5" />
      <circle cx="12" cy="7.5" r="1.5" />
      <path d="M9 11H6.5M15 11h2.5M9 14.5H7M15 14.5h2" />
    </svg>
  );
}

export function ReportFlagIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M5 21V4h12l-2.5 5L17 14H5" />
    </svg>
  );
}

export function MedicalCrossIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M12 7v10M7 12h10" strokeWidth={2.4} />
    </svg>
  );
}

export function ShieldCheckIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z" />
      <path d="M9 12.2l2.2 2.2 4.2-4.4" />
    </svg>
  );
}

export function LocateGpsIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <circle cx="12" cy="12" r="5" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function LayersIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M12 3l9 5-9 5-9-5 9-5z" />
      <path d="M3 13l9 5 9-5" />
      <path d="M3 17l9 5 9-5" />
    </svg>
  );
}

export function ShareIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <circle cx="18" cy="5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="19" r="2.5" />
      <path d="M8.3 10.8l7.4-4.6M8.3 13.2l7.4 4.6" />
    </svg>
  );
}

export function RouteArrowIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M3 11l18-8-8 18-2.5-7.5L3 11z" />
    </svg>
  );
}

export function CameraIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M4 7h4l1.5-2h5L16 7h4v12H4V7z" />
      <circle cx="12" cy="13" r="3.2" />
    </svg>
  );
}

export function AlertTriangleIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M12 3L2.5 20h19L12 3z" />
      <path d="M12 9.5v4.5" />
      <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function CloseIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function ListIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M8 6h13M8 12h13M8 18h13" />
      <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function DownloadIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M12 4v11M7.5 11.5L12 16l4.5-4.5M4 19h16" />
    </svg>
  );
}

export function LockIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
    </svg>
  );
}

export function PhoneIcon({ size = 20, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5z" />
    </svg>
  );
}

export function ChevronUpIcon({ size = 18, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M6 14l6-6 6 6" />
    </svg>
  );
}

export function ChevronDownIcon({ size = 18, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M6 10l6 6 6-6" />
    </svg>
  );
}

export function CheckIcon({ size = 18, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M4.5 12.5l5 5 10-10" />
    </svg>
  );
}

/**
 * Diagram anatomi lapangan Paederus (Tomcat) untuk perbandingan visual di /cek-serangga
 * (terhubung langsung dengan panduan identifikasi ciri fisik pada docs/design.md).
 */
export function TomcatAnatomyDiagram() {
  return (
    <svg
      viewBox="0 0 360 150"
      role="img"
      aria-label="Diagram ciri fisik serangga Tomcat Paederus: panjang 7 sampai 10 milimeter, kepala hitam, dada oranye kemerahan, sayap pendek hitam kebiruan, dan perut belang oranye serta ujung hitam"
      className="w-full h-auto max-w-[360px]"
    >
      <rect x="0" y="0" width="360" height="150" rx="12" fill="#F8FAFC" stroke="#E2E8F0" />

      {/* Skala ukuran 7-10 mm */}
      <line x1="76" y1="22" x2="284" y2="22" stroke="#64748B" strokeWidth="1.2" />
      <line x1="76" y1="17" x2="76" y2="27" stroke="#64748B" strokeWidth="1.2" />
      <line x1="284" y1="17" x2="284" y2="27" stroke="#64748B" strokeWidth="1.2" />
      <text x="180" y="16" textAnchor="middle" fill="#475569" fontSize="11" fontWeight="700" fontFamily="monospace">
        Panjang tubuh 7-10 mm (ramping)
      </text>

      {/* Antena & kaki */}
      <path d="M84 68 L58 55 M84 78 L58 91" stroke="#0F172A" strokeWidth="1.8" fill="none" />
      <path d="M126 62 L114 44 M126 84 L114 102" stroke="#0F172A" strokeWidth="1.8" fill="none" />
      <path d="M162 60 L158 42 M162 86 L158 104" stroke="#0F172A" strokeWidth="1.8" fill="none" />
      <path d="M198 62 L212 44 M198 84 L212 102" stroke="#0F172A" strokeWidth="1.8" fill="none" />

      {/* Kepala hitam */}
      <ellipse cx="96" cy="73" rx="16" ry="12" fill="#0F172A" />

      {/* Dada / Pronotum oranye */}
      <rect x="111" y="61" width="34" height="24" rx="10" fill="#EA580C" stroke="#9A3412" strokeWidth="1.2" />

      {/* Sayap pendek (Elytra) hitam kebiruan */}
      <rect x="144" y="59" width="42" height="28" rx="6" fill="#1E293B" stroke="#0F172A" strokeWidth="1.2" />
      <line x1="145" y1="73" x2="185" y2="73" stroke="#475569" strokeWidth="1" />

      {/* Abdomen oranye bersegmen */}
      <rect x="185" y="61" width="58" height="24" rx="5" fill="#EA580C" stroke="#9A3412" strokeWidth="1.2" />
      <line x1="204" y1="62" x2="204" y2="84" stroke="#9A3412" strokeWidth="1" />
      <line x1="224" y1="62" x2="224" y2="84" stroke="#9A3412" strokeWidth="1" />

      {/* Ujung perut hitam */}
      <path d="M242 61 h26 c10 0 18 5 18 12 s-8 12-18 12 h-26 z" fill="#0F172A" />

      {/* Label petunjuk anatomi */}
      <text x="96" y="122" textAnchor="middle" fill="#0F172A" fontSize="10.5" fontWeight="700">Kepala</text>
      <text x="96" y="135" textAnchor="middle" fill="#475569" fontSize="10">Hitam</text>

      <text x="148" y="122" textAnchor="middle" fill="#9A3412" fontSize="10.5" fontWeight="700">Dada &amp; Sayap</text>
      <text x="148" y="135" textAnchor="middle" fill="#475569" fontSize="10">Oranye + Hitam</text>

      <text x="236" y="122" textAnchor="middle" fill="#0F172A" fontSize="10.5" fontWeight="700">Perut Belang</text>
      <text x="236" y="135" textAnchor="middle" fill="#475569" fontSize="10">Oranye &amp; Ujung Hitam</text>
    </svg>
  );
}
