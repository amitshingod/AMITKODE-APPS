"use client";

import React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Compass, Home, PlusCircle, User } from "lucide-react";
import { LiquidTabs, type LiquidTabItem } from "@/components/interactions/LiquidTabs";

const DOCK_ITEMS: LiquidTabItem[] = [
  {
    id: "/",
    label: "Home",
    icon: <Home className="h-[19px] w-[19px]" />,
    color: [56, 189, 248],
  },
  {
    id: "/discover",
    label: "Explore",
    icon: <Compass className="h-[19px] w-[19px]" />,
    color: [46, 229, 157],
  },
  {
    id: "/publish",
    label: "Publish",
    icon: <PlusCircle className="h-[19px] w-[19px]" />,
    color: [255, 92, 138],
  },
  {
    id: "/profile",
    label: "You",
    icon: <User className="h-[19px] w-[19px]" />,
    color: [251, 191, 36],
  },
];

export function LiquidBottomDock() {
  const pathname = usePathname();
  const router = useRouter();

  const activeId =
    pathname.startsWith("/discover") ||
    pathname.startsWith("/search") ||
    pathname.startsWith("/apps/")
      ? "/discover"
    : pathname.startsWith("/publish")
    ? "/publish"
    : pathname.startsWith("/profile") ||
      pathname.startsWith("/dashboard") ||
      pathname.startsWith("/bookmarks") ||
      pathname.startsWith("/login") ||
      pathname.startsWith("/admin")
    ? "/profile"
    : "/";

  return (
    <div className="fixed bottom-4 left-1/2 z-40 w-[min(372px,calc(100vw-24px))] -translate-x-1/2">
      <LiquidTabs
        items={DOCK_ITEMS}
        activeId={activeId}
        onChange={(id) => router.push(id)}
        webgl
        className="w-full"
      />
    </div>
  );
}
