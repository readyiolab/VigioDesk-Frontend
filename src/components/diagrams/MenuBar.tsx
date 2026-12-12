import { useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MenuItemDef } from "./FusionTopBar";

type MenuDef = { id: string; label: string; items: MenuItemDef[] };

type Props = {
  menus: MenuDef[];
  className?: string;
};

function MenuItemsList({
  items,
  onClose,
}: {
  items: MenuItemDef[];
  onClose: () => void;
}) {
  const [subIdx, setSubIdx] = useState<number | null>(null);
  return (
    <div className="min-w-[220px] rounded border border-[#cfd8e3] bg-white py-1 shadow-lg">
      {items.map((item, i) => {
        if (item.type === "sep") {
          return <div key={`sep-${i}`} className="my-1 border-t border-[#e2e8f0]" />;
        }
        if (item.type === "submenu") {
          return (
            <div
              key={item.label}
              className="relative"
              onMouseEnter={() => setSubIdx(i)}
              onMouseLeave={() => setSubIdx((cur) => (cur === i ? null : cur))}
            >
              <button
                type="button"
                className="flex w-full items-center justify-between gap-4 px-3 py-1.5 text-left hover:bg-[#eff6ff]"
                onClick={() => setSubIdx(i)}
              >
                <span>{item.label}</span>
                <ChevronRight className="size-3.5 text-[#94a3b8]" />
              </button>
              {subIdx === i ? (
                <div className="absolute left-full top-0 z-[80] pl-0.5">
                  <MenuItemsList items={item.items} onClose={onClose} />
                </div>
              ) : null}
            </div>
          );
        }
        return (
          <button
            key={item.label}
            type="button"
            disabled={item.disabled}
            onMouseEnter={() => setSubIdx(null)}
            className="flex w-full items-center justify-between gap-6 px-3 py-1.5 text-left hover:bg-[#eff6ff] disabled:opacity-40"
            onClick={() => {
              item.onClick?.();
              onClose();
            }}
          >
            <span>
              {item.checked !== undefined ? (
                <span className="mr-1.5 inline-block w-3 text-center font-bold text-[#2563eb]">
                  {item.checked ? "✓" : ""}
                </span>
              ) : null}
              {item.label}
            </span>
            {item.shortcut && (
              <span className="text-[10px] text-[#94a3b8]">{item.shortcut}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function MenuBar({ menus, className }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearLeaveTimer = () => {
    if (leaveTimer.current) {
      clearTimeout(leaveTimer.current);
      leaveTimer.current = null;
    }
  };

  const scheduleClose = () => {
    clearLeaveTimer();
    leaveTimer.current = setTimeout(() => setOpenId(null), 150);
  };

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpenId(null);
    };
    document.addEventListener("mousedown", onDoc);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      clearLeaveTimer();
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className={cn("relative flex items-center gap-0.5 text-[12px]", className)}
      onMouseEnter={clearLeaveTimer}
      onMouseLeave={scheduleClose}
    >
      {menus.map((menu) => (
        <div key={menu.id} className="relative">
          <button
            type="button"
            className={cn(
              "rounded px-2 py-0.5 hover:bg-[#e2e8f0]",
              openId === menu.id && "bg-[#e2e8f0]"
            )}
            onClick={() => setOpenId((v) => (v === menu.id ? null : menu.id))}
            onMouseEnter={() => {
              clearLeaveTimer();
              if (openId) setOpenId(menu.id);
            }}
          >
            {menu.label}
          </button>
          {openId === menu.id && (
            <div className="absolute left-0 top-full z-[70] mt-0.5" onMouseEnter={clearLeaveTimer}>
              <MenuItemsList items={menu.items} onClose={() => setOpenId(null)} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
