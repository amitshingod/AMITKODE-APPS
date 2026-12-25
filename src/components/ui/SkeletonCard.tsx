import React from "react";

export function SkeletonCard() {
  return (
    <div className="glass-card rounded-3xl p-4">
      <div className="flex items-start gap-3.5">
        <div className="skeleton-glass h-14 w-14 shrink-0 rounded-2xl" />
        <div className="flex-1 space-y-2 pt-1">
          <div className="skeleton-glass h-4 w-2/3" />
          <div className="skeleton-glass h-3 w-full" />
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <div className="skeleton-glass h-5 w-20 rounded-full" />
        <div className="skeleton-glass h-5 w-16 rounded-full" />
      </div>
    </div>
  );
}
