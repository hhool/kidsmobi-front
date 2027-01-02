/**
 * Recharts radar chart implementation, loaded only through
 * LazySafetyRadarChart. Keeping `recharts` (charts-vendor, ~317 KB raw /
 * ~95 KB unused on first paint) out of the static import graph of
 * EvaluationsSection and DetailedProductView removes it from the initial
 * bundle of every review and product page (2027-01-02 audit M8 / H2).
 *
 * The surrounding LazySafetyRadarChart reserves the same 300px box, so
 * swapping the skeleton for the chart causes no layout shift.
 */
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

export interface SafetyRadarDatum {
  subject: string;
  scoreA: number;
}

export interface SafetyRadarChartProps {
  radarData: SafetyRadarDatum[];
  seriesName: string;
  isDark?: boolean;
  className?: string;
  ariaLabel?: string;
  tooltipVariant?: "detail" | "review";
  tickClassName?: string;
  bare?: boolean;
}

function CustomRadarTooltip({ active, payload, variant }: { active?: boolean; payload?: any[]; variant: "detail" | "review" }) {
  if (!active || !payload || payload.length === 0) return null;
  const data = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-xl space-y-2 text-xs pointer-events-none z-50">
      <div className="font-bold text-slate-800 border-b border-slate-50 pb-2 flex items-center gap-2">
        <div className="w-1.5 h-1.5 rounded-full bg-orange-500"></div>
        {data.subject}
      </div>
      {variant === "detail" ? (
        <div className="space-y-1.5">
          {payload.map((item: any, idx: number) => (
            <div key={idx} className="flex items-center justify-between gap-8">
              <span className="text-slate-500 font-medium">{item.name}:</span>
              <span className={`${item.dataKey === "scoreA" ? "text-orange-600" : "text-indigo-600"} font-black text-right`}>
                {item.value} / 10
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-8">
          <span className="text-slate-500 font-medium">Score:</span>
          <span className="text-orange-600 font-black text-right">{Number(data.scoreA).toFixed(1)} / 10</span>
        </div>
      )}
    </div>
  );
}

export default function SafetyRadarChartImpl({
  radarData,
  seriesName,
  isDark = false,
  className = "h-[300px] w-full rounded-[32px] border p-4",
  ariaLabel,
  tooltipVariant = "review",
  tickClassName,
  bare = false,
}: SafetyRadarChartProps) {
  const tickClass = tickClassName || `font-bold text-[11px] ${isDark ? "fill-slate-300" : "fill-slate-400"}`;
  return (
    <div
      className={bare ? className : `${className} ${isDark ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-100"}`}
      role="img"
      aria-label={ariaLabel}
    >
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
          <PolarGrid stroke="#e2e8f0" />
          <PolarAngleAxis
            dataKey="subject"
            tick={(props: any) => {
              const { payload, x, y, textAnchor, verticalAnchor, ...rest } = props;
              return (
                <text {...rest} x={x} y={y} textAnchor={textAnchor} className={tickClass}>
                  {payload.value}
                </text>
              );
            }}
          />
          <PolarRadiusAxis domain={[0, 10]} tick={false} axisLine={false} />
          <Tooltip content={<CustomRadarTooltip variant={tooltipVariant} />} />
          <Radar
            name={seriesName}
            dataKey="scoreA"
            stroke="#f97316"
            fill="#f97316"
            fillOpacity={0.2}
            strokeWidth={3}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
