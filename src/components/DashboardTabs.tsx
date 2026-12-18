"use client";

import { useState, type ReactNode } from "react";
import { onTablistKeyDown } from "@/lib/a11y";

export type TabItem = {
  id: string;
  label: string;
  count?: number;
  content: ReactNode;
};

export function DashboardTabs({
  tabs,
  defaultTab,
}: {
  tabs: TabItem[];
  defaultTab?: string;
}) {
  const [activeId, setActiveId] = useState(defaultTab || tabs[0]?.id || "");
  const activeTab = tabs.find((t) => t.id === activeId) || tabs[0];

  return (
    <div>
      <div className="workspace-tabs" role="tablist" onKeyDown={onTablistKeyDown}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab?.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`dash-tab-${tab.id}`}
              aria-selected={isActive}
              className={`workspace-tab ${isActive ? "active" : ""}`}
              onClick={() => setActiveId(tab.id)}
            >
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <span className="workspace-tab-count">{tab.count}</span>
              )}
            </button>
          );
        })}
      </div>

      <div style={{ marginTop: 20 }}>{activeTab?.content}</div>
    </div>
  );
}
