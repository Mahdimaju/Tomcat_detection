import { Suspense } from "react";
import { RadarDashboard } from "@/components/radar-dashboard";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="w-full h-[calc(100dvh-64px)] md:h-[calc(100dvh-56px)] bg-[#E9EEF3] flex items-center justify-center p-6">
          <p className="text-[14px] font-semibold text-[#475569]">
            Menyiapkan Peta Radar Banjarmasin...
          </p>
        </div>
      }
    >
      <RadarDashboard />
    </Suspense>
  );
}
