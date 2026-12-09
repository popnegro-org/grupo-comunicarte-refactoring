import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../../lib/utils';

export interface DetailTab {
  id: string;
  label: string;
  content: ReactNode;
}

interface DetailTabsProps {
  tabs: DetailTab[];
}

export function DetailTabs({ tabs }: DetailTabsProps) {
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeId, setActiveId] = useState(tabs[0]?.id);
  const activeTab = tabs.find((tab) => tab.id === activeId) ?? tabs[0];

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = tabs.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    setActiveId(tabs[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  if (!tabs.length) return null;

  const activeTabId = baseId + '-tab-' + activeTab.id;
  const activePanelId = baseId + '-panel-' + activeTab.id;

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div
        role="tablist"
        aria-label="Detalle del soporte"
        aria-orientation="horizontal"
        className="flex overflow-x-auto border-b border-gray-200 bg-gray-50"
      >
        {tabs.map((tab, index) => {
          const isActive = tab.id === activeTab.id;
          const tabId = baseId + '-tab-' + tab.id;
          const panelId = baseId + '-panel-' + tab.id;
          return (
            <button
              key={tab.id}
              ref={(node) => { tabRefs.current[index] = node; }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={panelId}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveId(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={cn(
                'relative min-h-11 min-w-max flex-1 px-4 py-3 text-xs font-semibold tracking-wide transition-colors focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966] focus-visible:ring-inset',
                isActive ? 'bg-white text-[#173B57]' : 'text-gray-600 hover:bg-white hover:text-[#173B57]'
              )}
            >
              {tab.label}
              {isActive && (
                <motion.span
                  layoutId={baseId + '-detail-tab-underline'}
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-[#009966]"
                  transition={{ duration: 0.2 }}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="min-h-[120px] p-4 sm:p-5">
        {tabs.filter((tab) => tab.id !== activeTab.id).map((tab) => (
          <div
            key={tab.id}
            id={baseId + '-panel-' + tab.id}
            role="tabpanel"
            aria-labelledby={baseId + '-tab-' + tab.id}
            tabIndex={-1}
            hidden
          >
            {tab.content}
          </div>
        ))}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab.id}
            id={activePanelId}
            role="tabpanel"
            aria-labelledby={activeTabId}
            tabIndex={0}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009966] focus-visible:ring-offset-2"
          >
            {activeTab.content}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
