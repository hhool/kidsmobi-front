/**
 * Deferred charts-vendor boundary. The fixed-height skeleton matches
 * SafetyRadarChartImpl's 300px frame exactly, so hydration of the chart chunk
 * never contributes to CLS.
 */
import { lazy, Suspense } from "react";
import type { SafetyRadarChartProps } from "./SafetyRadarChartImpl";

const SafetyRadarChartImpl = lazy(() => import("./SafetyRadarChartImpl"));

export default function LazySafetyRadarChart(props: SafetyRadarChartProps) {
  const { isDark = false, className = "h-[300px] w-full rounded-[32px] border p-4", ariaLabel, bare = false } = props;
  return (
    <Suspense
      fallback={
        <div
          className={bare ? className : `${className} ${isDark ? "bg-slate-800/50 border-slate-700" : "bg-white border-slate-100"}`}
          role="img"
          aria-label={ariaLabel}
        />
      }
    >
      <SafetyRadarChartImpl {...props} />
    </Suspense>
  );
}
