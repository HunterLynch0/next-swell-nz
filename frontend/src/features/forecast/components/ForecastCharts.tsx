import type { ReactNode } from 'react'
import {
  waveChartSeries,
  windChartSeries,
} from '../chartData'
import type {
  ForecastChartPoint,
  ForecastChartSeries,
} from '../chartData'
import { formatForecastTime } from '../forecastTime'
import type { ForecastHour } from '../types'

interface SeriesStyle {
  colour: string
  dash?: string
  marker: 'circle' | 'diamond' | 'square'
}

const SERIES_STYLES: Readonly<Record<string, SeriesStyle>> = {
  'total-wave': { colour: '#67e8f9', marker: 'circle' },
  'primary-swell': {
    colour: '#f8fafc',
    dash: '7 4',
    marker: 'square',
  },
  'secondary-swell': {
    colour: '#a5b4fc',
    dash: '2 4',
    marker: 'diamond',
  },
  'sustained-wind': { colour: '#67e8f9', marker: 'circle' },
  'wind-gusts': {
    colour: '#fbbf24',
    dash: '7 4',
    marker: 'square',
  },
}

const DEFAULT_SERIES_STYLE: SeriesStyle = {
  colour: '#cbd5e1',
  marker: 'circle',
}

function upperBound(series: readonly ForecastChartSeries[]): number {
  const values = series.flatMap((candidate) =>
    candidate.points.flatMap((point) =>
      point.value === null ? [] : [point.value],
    ),
  )
  const maximum = Math.max(0, ...values)

  if (maximum === 0) {
    return 1
  }

  return Math.max(1, Math.ceil(maximum * 1.15 * 2) / 2)
}

function linePath(
  points: readonly ForecastChartPoint[],
  x: (index: number) => number,
  y: (value: number) => number,
): string {
  let path = ''
  let segmentOpen = false

  points.forEach((point, index) => {
    if (point.value === null) {
      segmentOpen = false
      return
    }

    path += `${segmentOpen ? ' L' : ' M'} ${x(index)} ${y(point.value)}`
    segmentOpen = true
  })

  return path.trim()
}

function tickIndices(length: number): number[] {
  if (length <= 1) {
    return length === 0 ? [] : [0]
  }

  return [...new Set([
    0,
    Math.round((length - 1) / 3),
    Math.round(((length - 1) * 2) / 3),
    length - 1,
  ])]
}

function marker(
  style: SeriesStyle,
  x: number,
  y: number,
  key: string,
): ReactNode {
  if (style.marker === 'square') {
    return (
      <rect
        fill={style.colour}
        height="4"
        key={key}
        width="4"
        x={x - 2}
        y={y - 2}
      />
    )
  }

  if (style.marker === 'diamond') {
    return (
      <rect
        fill={style.colour}
        height="4"
        key={key}
        transform={`rotate(45 ${x} ${y})`}
        width="4"
        x={x - 2}
        y={y - 2}
      />
    )
  }

  return <circle cx={x} cy={y} fill={style.colour} key={key} r="2" />
}

function ForecastLineChart({
  emptyMessage,
  hourly,
  series,
  title,
  unit,
  timezone,
}: {
  emptyMessage: string
  hourly: readonly ForecastHour[]
  series: readonly ForecastChartSeries[]
  title: string
  unit: string
  timezone: string
}) {
  if (series.length === 0) {
    return (
      <section className="rounded-xl border border-white/10 bg-white/[0.025] p-3">
        <h4 className="text-xs font-semibold text-slate-200">{title}</h4>
        <p className="mt-3 text-xs leading-5 text-slate-500">{emptyMessage}</p>
      </section>
    )
  }

  const viewWidth = 360
  const viewHeight = 190
  const plot = { left: 34, right: 10, top: 14, bottom: 30 }
  const plotWidth = viewWidth - plot.left - plot.right
  const plotHeight = viewHeight - plot.top - plot.bottom
  const maximum = upperBound(series)
  const x = (index: number) =>
    plot.left +
    (hourly.length <= 1 ? plotWidth / 2 : (index / (hourly.length - 1)) * plotWidth)
  const y = (value: number) => plot.top + plotHeight - (value / maximum) * plotHeight
  const axisValues = [0, maximum / 2, maximum]

  return (
    <section className="min-w-0 rounded-xl border border-white/10 bg-white/[0.025] p-3">
      <h4 className="text-xs font-semibold text-slate-200">{title}</h4>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1" aria-label={`${title} legend`}>
        {series.map((candidate) => {
          const style = SERIES_STYLES[candidate.id] ?? DEFAULT_SERIES_STYLE

          return (
            <span
              className="inline-flex items-center gap-1.5 text-[0.64rem] text-slate-400"
              key={candidate.id}
            >
              <svg aria-hidden="true" className="h-2 w-5" viewBox="0 0 20 8">
                <line
                  stroke={style.colour}
                  strokeDasharray={style.dash}
                  strokeWidth="2"
                  x1="1"
                  x2="19"
                  y1="4"
                  y2="4"
                />
              </svg>
              {candidate.label}
              <span className="sr-only">
                {style.dash === undefined ? ', solid line' : ', dashed line'}
              </span>
            </span>
          )
        })}
      </div>

      <svg
        aria-describedby={`${title.replaceAll(' ', '-').toLowerCase()}-description`}
        aria-label={`${title}, vertical axis in ${unit}, horizontal axis in local forecast time`}
        className="mt-2 block h-auto w-full min-w-0"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        viewBox={`0 0 ${viewWidth} ${viewHeight}`}
      >
        <desc id={`${title.replaceAll(' ', '-').toLowerCase()}-description`}>
          All available hourly values are plotted. Missing provider values are
          left as gaps. Exact values remain available in the hourly conditions
          list below.
        </desc>
        {axisValues.map((value) => (
          <g key={value}>
            <line
              stroke="rgba(148, 163, 184, 0.18)"
              strokeWidth="1"
              x1={plot.left}
              x2={viewWidth - plot.right}
              y1={y(value)}
              y2={y(value)}
            />
            <text
              fill="#64748b"
              fontSize="9"
              textAnchor="end"
              x={plot.left - 5}
              y={y(value) + 3}
            >
              {value.toFixed(value < 10 ? 1 : 0)}
            </text>
          </g>
        ))}
        {tickIndices(hourly.length).map((index) => (
          <text
            fill="#64748b"
            fontSize="9"
            key={hourly[index]?.time}
            textAnchor={index === 0 ? 'start' : index === hourly.length - 1 ? 'end' : 'middle'}
            x={x(index)}
            y={viewHeight - 8}
          >
            {hourly[index] === undefined
              ? ''
              : formatForecastTime(hourly[index].time, timezone)}
          </text>
        ))}
        {series.map((candidate) => {
          const style = SERIES_STYLES[candidate.id] ?? DEFAULT_SERIES_STYLE

          return (
            <g aria-label={`${candidate.label} series`} key={candidate.id}>
              <path
                d={linePath(candidate.points, x, y)}
                fill="none"
                stroke={style.colour}
                strokeDasharray={style.dash}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
              {candidate.points.map((point, index) =>
                point.value === null
                  ? null
                  : marker(
                      style,
                      x(index),
                      y(point.value),
                      `${candidate.id}-${point.time}`,
                    ),
              )}
            </g>
          )
        })}
      </svg>
    </section>
  )
}

export function WaveForecastChart({
  hourly,
  timezone,
}: {
  hourly: readonly ForecastHour[]
  timezone: string
}) {
  return (
    <ForecastLineChart
      emptyMessage="No wave or swell heights are available for this day."
      hourly={hourly}
      series={waveChartSeries(hourly)}
      timezone={timezone}
      title="Wave and swell"
      unit="metres"
    />
  )
}

export function WindForecastChart({
  hourly,
  timezone,
}: {
  hourly: readonly ForecastHour[]
  timezone: string
}) {
  return (
    <ForecastLineChart
      emptyMessage="No wind or gust speeds are available for this day."
      hourly={hourly}
      series={windChartSeries(hourly)}
      timezone={timezone}
      title="Wind and gusts"
      unit="knots"
    />
  )
}
