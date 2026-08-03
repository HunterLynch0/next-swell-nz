import { useEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import type { ForecastDay } from '../forecastTime'
import { formatForecastDayLabel } from '../forecastTime'

interface ForecastDayTabsProps {
  days: readonly ForecastDay[]
  selectedDayKey: string
  timezone: string
  onSelectDay: (dateKey: string) => void
}

export function ForecastDayTabs({
  days,
  selectedDayKey,
  timezone,
  onSelectDay,
}: ForecastDayTabsProps) {
  const tabListRef = useRef<HTMLDivElement>(null)
  const tabRefs = useRef(new Map<string, HTMLButtonElement>())

  useEffect(() => {
    const tabList = tabListRef.current
    const selectedTab = tabRefs.current.get(selectedDayKey)

    if (tabList === null || selectedTab === undefined) {
      return
    }

    const tabListRect = tabList.getBoundingClientRect()
    const selectedTabRect = selectedTab.getBoundingClientRect()

    if (selectedTabRect.left < tabListRect.left) {
      tabList.scrollLeft += selectedTabRect.left - tabListRect.left
    } else if (selectedTabRect.right > tabListRect.right) {
      tabList.scrollLeft += selectedTabRect.right - tabListRect.right
    }
  }, [selectedDayKey])

  const selectAtIndex = (index: number) => {
    const day = days[index]

    if (day === undefined) {
      return
    }

    onSelectDay(day.dateKey)
    window.requestAnimationFrame(() => tabRefs.current.get(day.dateKey)?.focus())
  }

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null

    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % days.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + days.length) % days.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = days.length - 1
    }

    if (nextIndex !== null) {
      event.preventDefault()
      selectAtIndex(nextIndex)
    }
  }

  return (
    <div
      aria-label="Forecast days"
      className="mt-4 flex min-w-0 gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]"
      ref={tabListRef}
      role="tablist"
    >
      {days.map((day, index) => {
        const isSelected = day.dateKey === selectedDayKey

        return (
          <button
            aria-controls={`forecast-day-panel-${day.dateKey}`}
            aria-selected={isSelected}
            className={`min-h-10 shrink-0 rounded-lg border px-3 py-2 text-xs font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-cyan-200 ${
              isSelected
                ? 'border-cyan-200/60 bg-cyan-300 text-slate-950 shadow-sm'
                : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20 hover:text-white'
            }`}
            id={`forecast-day-tab-${day.dateKey}`}
            key={day.dateKey}
            onClick={() => onSelectDay(day.dateKey)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            ref={(element) => {
              if (element === null) {
                tabRefs.current.delete(day.dateKey)
              } else {
                tabRefs.current.set(day.dateKey, element)
              }
            }}
            role="tab"
            tabIndex={isSelected ? 0 : -1}
            type="button"
          >
            <span className="block">
              {formatForecastDayLabel(day.dateKey, timezone)}
            </span>
            <span
              aria-hidden="true"
              className={`mt-0.5 block text-[0.62rem] ${
                isSelected ? 'text-slate-700' : 'text-slate-500'
              }`}
            >
              {day.hourly.length} hours
            </span>
          </button>
        )
      })}
    </div>
  )
}
