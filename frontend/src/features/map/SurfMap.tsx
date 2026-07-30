import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import mapLibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type { Map as MapLibreMap, Marker } from 'maplibre-gl'
import type { DisplaySpot } from '../spots/types'
import {
  DEMO_MAP_STYLE_URL,
  NEW_ZEALAND_MAP_VIEW,
  SELECTED_SPOT_ZOOM,
} from './config'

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

interface MarkerBinding {
  marker: Marker
  element: HTMLButtonElement
  handleClick: (event: MouseEvent) => void
}

function createSpotMarker(
  map: MapLibreMap,
  spot: DisplaySpot,
  isSelected: boolean,
  onSelectSpot: (spot: DisplaySpot) => void,
): MarkerBinding {
  const element = document.createElement('button')
  element.type = 'button'
  element.className = [
    'surf-marker',
    spot.spotType === 'USER_CREATED' ? 'surf-marker--private' : '',
    isSelected ? 'surf-marker--selected' : '',
  ]
    .filter(Boolean)
    .join(' ')
  element.setAttribute('aria-label', `Select ${spot.name}`)
  element.title = `${spot.name}, ${spot.region}`

  const handleClick = (event: MouseEvent) => {
    event.stopPropagation()
    onSelectSpot(spot)
  }

  element.addEventListener('click', handleClick)

  const marker = new maplibregl.Marker({
    element,
    anchor: 'center',
  })
    .setLngLat([spot.longitude, spot.latitude])
    .addTo(map)

  return {
    marker,
    element,
    handleClick,
  }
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
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    const mapContainer = mapContainerRef.current

    if (mapContainer === null || mapRef.current !== null) {
      return
    }

    let styleLoaded = false
    let map: MapLibreMap | null = null
    let resizeObserver: ResizeObserver | null = null
    let resizeFrame: number | null = null

    const handleLoad = () => {
      if (map === null) {
        return
      }

      styleLoaded = true
      setIsLoading(false)
      setError(false)
      console.info('MapLibre map loaded')
      console.info('MapLibre map view:', {
        center: map.getCenter(),
        zoom: map.getZoom(),
      })
    }

    const handleError = (event: maplibregl.ErrorEvent) => {
      console.error('MapLibre error:', event.error ?? event)

      if (!styleLoaded) {
        setError(true)
      }
    }

    const constructionFrame = window.requestAnimationFrame(() => {
      if (mapRef.current !== null) {
        return
      }

      console.info('Constructing MapLibre map')
      console.info('MapLibre container dimensions:', {
        width: mapContainer.clientWidth,
        height: mapContainer.clientHeight,
      })

      map = new maplibregl.Map({
        container: mapContainer,
        style: DEMO_MAP_STYLE_URL,
        center: [...NEW_ZEALAND_MAP_VIEW.center],
        zoom: NEW_ZEALAND_MAP_VIEW.zoom,
        minZoom: NEW_ZEALAND_MAP_VIEW.minZoom,
        maxZoom: NEW_ZEALAND_MAP_VIEW.maxZoom,
      })

      mapRef.current = map
      map.addControl(new maplibregl.NavigationControl(), 'top-right')
      map.on('load', handleLoad)
      map.on('error', handleError)

      resizeObserver = new ResizeObserver(() => {
        console.info('MapLibre container dimensions:', {
          width: mapContainer.clientWidth,
          height: mapContainer.clientHeight,
        })
        map?.resize()
      })
      resizeObserver.observe(mapContainer)

      resizeFrame = window.requestAnimationFrame(() => {
        map?.resize()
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
        map.remove()
        mapRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current

    if (map === null) {
      return
    }

    const markerBindings = spots.map((spot) =>
      createSpotMarker(
        map,
        spot,
        selectedSpot?.id === spot.id,
        onSelectSpot,
      ),
    )

    return () => {
      markerBindings.forEach(({ marker, element, handleClick }) => {
        element.removeEventListener('click', handleClick)
        marker.remove()
      })
    }
  }, [isLoading, onSelectSpot, selectedSpot?.id, spots])

  useEffect(() => {
    const map = mapRef.current

    if (map === null || !placementMode) {
      return
    }

    const canvas = map.getCanvas()
    const previousCursor = canvas.style.cursor
    canvas.style.cursor = 'crosshair'

    const handleMapClick = (event: maplibregl.MapMouseEvent) => {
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

    if (map === null || pendingLocation === null) {
      return
    }

    const element = document.createElement('div')
    element.className = 'surf-marker surf-marker--pending'
    element.setAttribute('aria-label', 'Pending private surf spot location')
    const marker = new maplibregl.Marker({ element, anchor: 'center' })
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

    mapRef.current?.flyTo({
      center: [selectedSpot.longitude, selectedSpot.latitude],
      zoom: SELECTED_SPOT_ZOOM,
      duration: 1200,
      essential: true,
    })
  }, [selectedSpot])

  useEffect(() => {
    const resizeFrame = window.requestAnimationFrame(() => {
      mapRef.current?.resize()
    })
    const resizeTimer = window.setTimeout(() => {
      mapRef.current?.resize()
    }, 220)

    return () => {
      window.cancelAnimationFrame(resizeFrame)
      window.clearTimeout(resizeTimer)
    }
  }, [sidebarOpen])

  return (
    <section
      aria-label="Interactive New Zealand surf map"
      className="relative min-h-0 min-w-0 flex-1 overflow-hidden bg-cyan-950"
    >
      <div className="surf-map-container" ref={mapContainerRef} />

      {placementMode && pendingLocation === null && (
        <div
          className="pointer-events-none absolute inset-x-4 top-20 z-10 mx-auto max-w-sm rounded-xl border border-violet-200/25 bg-slate-950/92 px-4 py-3 text-center text-sm text-violet-100 shadow-xl"
          role="status"
        >
          Click the map to place your private spot. Press Escape to cancel.
        </div>
      )}

      {isLoading && !error && (
        <div
          className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-slate-950/80"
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

      {error && (
        <div
          className="absolute inset-0 z-20 grid place-items-center bg-slate-950/90 p-6 text-center"
          role="alert"
        >
          <div className="max-w-sm rounded-2xl border border-rose-300/20 bg-slate-900 p-6 shadow-2xl">
            <h2 className="font-semibold text-slate-50">Map unavailable</h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              The demo map style could not be loaded. Check your connection and
              refresh to try again.
            </p>
          </div>
        </div>
      )}
    </section>
  )
}
