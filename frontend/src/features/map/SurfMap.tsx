import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import mapLibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type { Map as MapLibreMap } from 'maplibre-gl'
import type { DisplaySpot } from '../spots/types'
import {
  BASEMAP_MODE_LABELS,
  getBasemapStyle,
  readStoredBasemapMode,
  storeBasemapMode,
} from './basemaps'
import type { BasemapMode } from './basemaps'
import {
  NEW_ZEALAND_MAP_VIEW,
  NEW_ZEALAND_VIEW_BOUNDS,
  SELECTED_SPOT_ZOOM,
} from './config'
import {
  SPOT_LAYER_ID,
  buildSpotFeatureCollection,
  ensureSpotLayers,
  updateSpotSource,
} from './spotLayers'

maplibregl.setWorkerUrl(mapLibreWorkerUrl)

interface SurfMapProps {
  spots: readonly DisplaySpot[]
  selectedSpot: DisplaySpot | null
  sidebarOpen: boolean
  placementMode: boolean
  pendingLocation: { latitude: number; longitude: number } | null
  onSelectSpot: (spot: DisplaySpot) => void
  onPlacementSelect: (location: {
    latitude: number
    longitude: number
  }) => void
}

interface ActiveStyleRequest {
  id: number
  mode: BasemapMode
  pending: boolean
}

interface BasemapFailure {
  mode: BasemapMode
  message: string
}

interface MapLibreErrorDetails {
  error?: Error
  sourceId?: string
  tile?: unknown
}

function basemapErrorMessage(mode: BasemapMode): string {
  return `${BASEMAP_MODE_LABELS[mode]} basemap data could not be loaded. Check the LINZ configuration and network connection, or choose the other map mode.`
}

function configurationErrorMessage(error: unknown): string {
  if (
    error instanceof Error &&
    error.message.includes('VITE_LINZ_BASEMAPS_API_KEY')
  ) {
    return error.message
  }

  return 'LINZ Basemaps could not be configured. Check the frontend environment and restart Vite.'
}

function getErrorDetails(
  event: maplibregl.ErrorEvent,
): MapLibreErrorDetails {
  return event as maplibregl.ErrorEvent & MapLibreErrorDetails
}

function inferErrorMode(
  event: maplibregl.ErrorEvent,
): BasemapMode | null {
  const details = getErrorDetails(event)
  const sourceId = details.sourceId?.toLowerCase() ?? ''
  const message = details.error?.message.toLowerCase() ?? ''

  if (sourceId.includes('topographic') || message.includes('topographic')) {
    return 'topographic'
  }

  if (
    sourceId.includes('aerial') ||
    message.includes('/tiles/aerial/') ||
    message.includes('linz aerial')
  ) {
    return 'aerial'
  }

  return null
}

function isNonFatalResourceError(event: maplibregl.ErrorEvent): boolean {
  const details = getErrorDetails(event)
  const message = details.error?.message.toLowerCase() ?? ''

  return (
    details.tile !== undefined ||
    details.sourceId !== undefined ||
    message.includes('tile') ||
    message.includes('sprite') ||
    message.includes('glyph')
  )
}

function fitNewZealandCamera(
  map: MapLibreMap,
  container: HTMLElement,
): void {
  const isCompact = container.clientWidth < 720 || container.clientHeight < 560
  const horizontalPadding = isCompact ? 24 : 48

  map.fitBounds(
    [
      [...NEW_ZEALAND_VIEW_BOUNDS[0]],
      [...NEW_ZEALAND_VIEW_BOUNDS[1]],
    ],
    {
      padding: {
        top: isCompact ? 76 : 64,
        right: horizontalPadding,
        bottom: isCompact ? 32 : 48,
        left: horizontalPadding,
      },
      duration: 0,
      maxZoom: 5.5,
    },
  )
}

export function SurfMap({
  spots,
  selectedSpot,
  sidebarOpen,
  placementMode,
  pendingLocation,
  onSelectSpot,
  onPlacementSelect,
}: SurfMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const [mapMode, setMapMode] = useState(readStoredBasemapMode)
  const selectedModeRef = useRef(mapMode)
  const requestSequenceRef = useRef(0)
  const activeStyleRequestRef = useRef<ActiveStyleRequest | null>(null)
  const handledRetryRef = useRef(0)
  const hasInitialCameraFitRef = useRef(false)
  const preserveCurrentCameraRef = useRef(false)
  const previousSidebarOpenRef = useRef(sidebarOpen)
  const spotsRef = useRef(spots)
  const onSelectSpotRef = useRef(onSelectSpot)
  const placementModeRef = useRef(placementMode)
  const spotDataRef = useRef(
    buildSpotFeatureCollection(spots, selectedSpot?.id ?? null),
  )
  const [isLoading, setIsLoading] = useState(true)
  const [isStyleLoading, setIsStyleLoading] = useState(false)
  const [retryAttempt, setRetryAttempt] = useState(0)
  const [failure, setFailure] = useState<BasemapFailure | null>(null)

  selectedModeRef.current = mapMode
  spotsRef.current = spots
  onSelectSpotRef.current = onSelectSpot
  placementModeRef.current = placementMode
  spotDataRef.current = buildSpotFeatureCollection(
    spots,
    selectedSpot?.id ?? null,
  )

  useEffect(() => {
    const mapContainer = mapContainerRef.current

    if (mapContainer === null || mapRef.current !== null) {
      return
    }

    let map: MapLibreMap | null = null
    let resizeObserver: ResizeObserver | null = null
    let resizeFrame: number | null = null
    let initialRequestId: number | null = null

    const handleLoad = () => {
      const activeRequest = activeStyleRequestRef.current

      if (
        map === null ||
        initialRequestId === null ||
        activeRequest === null ||
        activeRequest.id !== initialRequestId ||
        activeRequest.mode !== selectedModeRef.current
      ) {
        return
      }

      activeRequest.pending = false
      ensureSpotLayers(map, spotDataRef.current)
      setIsLoading(false)
      setIsStyleLoading(false)
      setFailure(null)
      console.info('MapLibre map loaded')
      console.info('MapLibre map view:', {
        center: map.getCenter(),
        zoom: map.getZoom(),
      })
    }

    const handleError = (event: maplibregl.ErrorEvent) => {
      const activeRequest = activeStyleRequestRef.current
      const errorMode = inferErrorMode(event)

      if (
        activeRequest === null ||
        !activeRequest.pending ||
        isNonFatalResourceError(event) ||
        (errorMode !== null && errorMode !== activeRequest.mode)
      ) {
        console.warn('MapLibre basemap resource warning')
        return
      }

      activeRequest.pending = false
      setIsLoading(false)
      setIsStyleLoading(false)
      setFailure({
        mode: activeRequest.mode,
        message: basemapErrorMessage(activeRequest.mode),
      })
      console.error('MapLibre basemap style failed to load')
    }

    const handleMoveStart = (event: maplibregl.MapMovementEvent) => {
      if (event.originalEvent !== undefined) {
        preserveCurrentCameraRef.current = true
      }
    }

    const handleSpotClick = (event: maplibregl.MapLayerMouseEvent) => {
      const spotId = Number(event.features?.[0]?.properties?.id)
      const spot = spotsRef.current.find((candidate) => candidate.id === spotId)

      if (spot === undefined) {
        return
      }

      event.preventDefault()
      onSelectSpotRef.current(spot)
    }

    const handleSpotMouseEnter = () => {
      if (map !== null) {
        map.getCanvas().style.cursor = 'pointer'
      }
    }

    const handleSpotMouseLeave = () => {
      if (map !== null) {
        map.getCanvas().style.cursor = placementModeRef.current
          ? 'crosshair'
          : ''
      }
    }

    const constructionFrame = window.requestAnimationFrame(() => {
      if (mapRef.current !== null) {
        return
      }

      const initialMode = selectedModeRef.current
      let initialStyle

      try {
        initialStyle = getBasemapStyle(initialMode)
      } catch (configurationError) {
        setIsLoading(false)
        setFailure({
          mode: initialMode,
          message: configurationErrorMessage(configurationError),
        })
        return
      }

      console.info('Constructing MapLibre map')
      console.info('MapLibre container dimensions:', {
        width: mapContainer.clientWidth,
        height: mapContainer.clientHeight,
      })

      map = new maplibregl.Map({
        container: mapContainer,
        style: initialStyle,
        center: [...NEW_ZEALAND_MAP_VIEW.center],
        zoom: NEW_ZEALAND_MAP_VIEW.zoom,
        minZoom: NEW_ZEALAND_MAP_VIEW.minZoom,
        maxZoom: NEW_ZEALAND_MAP_VIEW.maxZoom,
      })

      mapRef.current = map
      initialRequestId = ++requestSequenceRef.current
      activeStyleRequestRef.current = {
        id: initialRequestId,
        mode: initialMode,
        pending: true,
      }
      map.addControl(new maplibregl.NavigationControl(), 'top-right')
      map.on('load', handleLoad)
      map.on('error', handleError)
      map.on('movestart', handleMoveStart)
      map.on('click', SPOT_LAYER_ID, handleSpotClick)
      map.on('mouseenter', SPOT_LAYER_ID, handleSpotMouseEnter)
      map.on('mouseleave', SPOT_LAYER_ID, handleSpotMouseLeave)

      resizeObserver = new ResizeObserver(() => {
        console.info('MapLibre container dimensions:', {
          width: mapContainer.clientWidth,
          height: mapContainer.clientHeight,
        })
        map?.resize()
      })
      resizeObserver.observe(mapContainer)

      resizeFrame = window.requestAnimationFrame(() => {
        if (map === null) {
          return
        }

        map.resize()
        fitNewZealandCamera(map, mapContainer)
        hasInitialCameraFitRef.current = true
      })
    })

    return () => {
      window.cancelAnimationFrame(constructionFrame)

      if (resizeFrame !== null) {
        window.cancelAnimationFrame(resizeFrame)
      }

      resizeObserver?.disconnect()

      if (map !== null) {
        map.off('load', handleLoad)
        map.off('error', handleError)
        map.off('movestart', handleMoveStart)
        map.off('click', SPOT_LAYER_ID, handleSpotClick)
        map.off('mouseenter', SPOT_LAYER_ID, handleSpotMouseEnter)
        map.off('mouseleave', SPOT_LAYER_ID, handleSpotMouseLeave)
        map.remove()
        mapRef.current = null
        activeStyleRequestRef.current = null
        hasInitialCameraFitRef.current = false
        preserveCurrentCameraRef.current = false
      }
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current

    if (map === null) {
      return
    }

    const activeRequest = activeStyleRequestRef.current
    const isRetry = handledRetryRef.current !== retryAttempt

    if (activeRequest?.mode === mapMode && !isRetry) {
      return
    }

    handledRetryRef.current = retryAttempt
    let nextStyle

    try {
      nextStyle = getBasemapStyle(mapMode)
    } catch (configurationError) {
      setIsLoading(false)
      setIsStyleLoading(false)
      setFailure({
        mode: mapMode,
        message: configurationErrorMessage(configurationError),
      })
      return
    }

    const center = map.getCenter()
    const camera = {
      center: [center.lng, center.lat] as [number, number],
      zoom: map.getZoom(),
      bearing: map.getBearing(),
      pitch: map.getPitch(),
    }
    const requestId = ++requestSequenceRef.current
    activeStyleRequestRef.current = {
      id: requestId,
      mode: mapMode,
      pending: true,
    }

    const handleStyleLoad = () => {
      const currentRequest = activeStyleRequestRef.current

      if (
        currentRequest === null ||
        currentRequest.id !== requestId ||
        currentRequest.mode !== mapMode ||
        selectedModeRef.current !== mapMode
      ) {
        return
      }

      currentRequest.pending = false
      ensureSpotLayers(map, spotDataRef.current)
      map.jumpTo(camera)
      setIsLoading(false)
      setIsStyleLoading(false)
      setFailure(null)
    }

    setIsLoading(false)
    setIsStyleLoading(true)
    setFailure(null)
    map.once('style.load', handleStyleLoad)

    try {
      map.setStyle(nextStyle)
    } catch {
      map.off('style.load', handleStyleLoad)
      const currentRequest = activeStyleRequestRef.current

      if (currentRequest?.id === requestId) {
        currentRequest.pending = false
      }

      setIsStyleLoading(false)
      setFailure({
        mode: mapMode,
        message: basemapErrorMessage(mapMode),
      })
    }

    return () => {
      map.off('style.load', handleStyleLoad)
    }
  }, [mapMode, retryAttempt])

  useEffect(() => {
    const map = mapRef.current

    if (map === null || isLoading) {
      return
    }

    updateSpotSource(map, spotDataRef.current)
  }, [isLoading, onSelectSpot, selectedSpot?.id, spots])

  useEffect(() => {
    const map = mapRef.current

    if (map === null || isLoading || !placementMode) {
      return
    }

    const canvas = map.getCanvas()
    const previousCursor = canvas.style.cursor
    canvas.style.cursor = 'crosshair'

    const handleMapClick = (event: maplibregl.MapMouseEvent) => {
      if (event.defaultPrevented) {
        return
      }

      onPlacementSelect({
        latitude: event.lngLat.lat,
        longitude: event.lngLat.lng,
      })
    }

    map.on('click', handleMapClick)

    return () => {
      map.off('click', handleMapClick)
      canvas.style.cursor = previousCursor
    }
  }, [isLoading, onPlacementSelect, placementMode])

  useEffect(() => {
    const map = mapRef.current

    if (map === null || isLoading || pendingLocation === null) {
      return
    }

    const root = document.createElement('div')
    root.className = 'surf-marker-root'
    root.style.transition = 'none'
    root.style.willChange = 'transform'
    root.setAttribute('aria-label', 'Pending private surf spot location')

    const visual = document.createElement('div')
    visual.className = 'surf-marker-visual surf-marker-visual--pending'
    visual.style.transition =
      'transform 150ms ease, background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease'
    root.append(visual)

    const marker = new maplibregl.Marker({ element: root, anchor: 'center' })
      .setLngLat([pendingLocation.longitude, pendingLocation.latitude])
      .addTo(map)

    return () => {
      marker.remove()
    }
  }, [isLoading, pendingLocation])

  useEffect(() => {
    if (selectedSpot === null) {
      return
    }

    preserveCurrentCameraRef.current = true
    mapRef.current?.flyTo({
      center: [selectedSpot.longitude, selectedSpot.latitude],
      zoom: SELECTED_SPOT_ZOOM,
      duration: 1200,
      essential: true,
    })
  }, [selectedSpot])

  useEffect(() => {
    if (previousSidebarOpenRef.current === sidebarOpen) {
      return
    }

    previousSidebarOpenRef.current = sidebarOpen
    const resizeFrame = window.requestAnimationFrame(() => {
      mapRef.current?.resize()
    })
    const resizeTimer = window.setTimeout(() => {
      const map = mapRef.current
      const container = mapContainerRef.current

      if (map === null || container === null) {
        return
      }

      map.resize()

      if (
        hasInitialCameraFitRef.current &&
        !preserveCurrentCameraRef.current
      ) {
        fitNewZealandCamera(map, container)
      }
    }, 220)

    return () => {
      window.cancelAnimationFrame(resizeFrame)
      window.clearTimeout(resizeTimer)
    }
  }, [sidebarOpen])

  const handleModeChange = (nextMode: BasemapMode) => {
    if (nextMode === mapMode) {
      return
    }

    storeBasemapMode(nextMode)
    setIsLoading(false)
    setIsStyleLoading(mapRef.current !== null)

    try {
      getBasemapStyle(nextMode)
      setFailure(null)
    } catch (configurationError) {
      setIsStyleLoading(false)
      setFailure({
        mode: nextMode,
        message: configurationErrorMessage(configurationError),
      })
    }

    setMapMode(nextMode)
  }

  const handleRetry = () => {
    setIsLoading(false)

    try {
      getBasemapStyle(mapMode)
      setIsStyleLoading(mapRef.current !== null)
      setFailure(null)
    } catch (configurationError) {
      setIsStyleLoading(false)
      setFailure({
        mode: mapMode,
        message: configurationErrorMessage(configurationError),
      })
    }

    setRetryAttempt((attempt) => attempt + 1)
  }

  const alternateMode: BasemapMode =
    mapMode === 'aerial' ? 'topographic' : 'aerial'

  return (
    <section
      aria-label="Interactive New Zealand surf map"
      className="relative min-h-0 min-w-0 flex-1 overflow-hidden bg-cyan-950"
    >
      <div className="surf-map-container" ref={mapContainerRef} />

      <div
        aria-label="Basemap"
        className="absolute top-16 right-3 z-50 flex rounded-lg border border-white/20 bg-slate-950/88 p-1 text-xs shadow-xl backdrop-blur"
        role="group"
      >
        {(['aerial', 'topographic'] as const).map((mode) => (
          <button
            aria-pressed={mapMode === mode}
            className={`rounded-md px-2.5 py-1.5 font-medium transition ${
              mapMode === mode
                ? 'bg-white text-slate-950'
                : 'text-slate-200 hover:bg-white/10'
            }`}
            key={mode}
            onClick={() => handleModeChange(mode)}
            type="button"
          >
            {BASEMAP_MODE_LABELS[mode]}
          </button>
        ))}
      </div>

      {isStyleLoading && (
        <div
          className="pointer-events-none absolute top-28 right-3 z-40 rounded-lg border border-white/15 bg-slate-950/88 px-3 py-2 text-xs text-slate-100 shadow-lg"
          role="status"
        >
          Loading {BASEMAP_MODE_LABELS[mapMode].toLowerCase()} basemap…
        </div>
      )}

      {placementMode && pendingLocation === null && (
        <div
          className="pointer-events-none absolute inset-x-4 top-20 z-10 mx-auto max-w-sm rounded-xl border border-violet-200/25 bg-slate-950/92 px-4 py-3 text-center text-sm text-violet-100 shadow-xl"
          role="status"
        >
          Click the map to place your private spot. Press Escape to cancel.
        </div>
      )}

      {isLoading && failure === null && (
        <div
          className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-slate-950/80"
          role="status"
        >
          <div className="flex items-center gap-3 rounded-full border border-cyan-200/20 bg-slate-900/85 px-5 py-3 text-sm text-cyan-50 shadow-2xl">
            <span
              aria-hidden="true"
              className="size-2 animate-pulse rounded-full bg-cyan-300"
            />
            Loading New Zealand surf map…
          </div>
        </div>
      )}

      {failure !== null && (
        <div
          className="pointer-events-none absolute inset-0 z-30 grid place-items-center bg-slate-950/90 p-6 text-center"
          role="alert"
        >
          <div className="pointer-events-auto max-w-sm rounded-2xl border border-rose-300/20 bg-slate-900 p-6 shadow-2xl">
            <h2 className="font-semibold text-slate-50">Map unavailable</h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              {failure.message}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button
                className="rounded-lg bg-rose-100 px-3 py-2 text-sm font-semibold text-rose-950 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-200"
                onClick={handleRetry}
                type="button"
              >
                Retry current mode
              </button>
              <button
                className="rounded-lg border border-slate-500 bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-100 transition hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
                onClick={() => handleModeChange(alternateMode)}
                type="button"
              >
                Switch to {BASEMAP_MODE_LABELS[alternateMode]}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
