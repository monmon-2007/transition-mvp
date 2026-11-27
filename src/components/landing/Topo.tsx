import { cn } from "@/lib/utils";

/** Faint topographic contour lines, the backdrop of the "map" the product draws for you. */
export function TopoBackdrop({ className }: { className?: string }) {
  const rings = [0, 1, 2, 3, 4, 5, 6, 7];
  return (
    <svg
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 h-full w-full text-primary", className)}
      viewBox="0 0 1200 700"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
    >
      <g stroke="currentColor" strokeWidth="1.2" opacity="0.09">
        {rings.map((i) => (
          <path
            key={`a${i}`}
            d={`M ${880 - i * 46} 140 C ${960 + i * 10} ${60 - i * 30}, ${1140 + i * 40} ${120 - i * 10}, ${1120 + i * 34} ${260 + i * 24} C ${1100 + i * 30} ${400 + i * 34}, ${960 + i * 6} ${430 + i * 40}, ${880 - i * 20} ${360 + i * 30} C ${800 - i * 40} ${300 + i * 20}, ${820 - i * 52} ${200 + i * 6}, ${880 - i * 46} 140 Z`}
          />
        ))}
        {rings.slice(0, 6).map((i) => (
          <path
            key={`b${i}`}
            d={`M ${-40} ${520 - i * 34} C ${160} ${470 - i * 40}, ${300 + i * 20} ${620 - i * 26}, ${520 + i * 30} ${600 - i * 30} S ${760 + i * 20} ${700 - i * 12}, ${820 + i * 40} ${760}`}
          />
        ))}
      </g>
    </svg>
  );
}
