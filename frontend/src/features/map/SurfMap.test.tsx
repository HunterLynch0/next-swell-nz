import { StrictMode } from 'react'
import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SurfSpot, UserSpot } from '../spots/types'
import { BASEMAP_MODE_STORAGE_KEY } from './basemaps'
import {
  PRIVATE_SPOT_HALO_LAYER_ID,
  PRIVATE_SPOT_LAYER_ID,
  PRIVATE_SPOT_SOURCE_ID,
  SPOT_HALO_LAYER_ID,
  SPOT_LAYER_ID,
  SPOT_SOURCE_ID,
} from './spotLayers'
import { SurfMap } from './SurfMap'

type EventHandler = (event?: unknown) => void

interface MockMapInstance {
  options: Record<string, unknown>
  canvas: HTMLCanvasElement
  removed: boolean
  styleCalls: unknown[]
  jumpCalls: unknown[]
  fitBoundsCalls: Array<{ bounds: unknown; options: unknown }>
  flyToCalls: unknown[]
  controls: Array<{ control: unknown; position: string | undefined }>
  handlers: Map<string, Set<EventHandler>>
  sources: Map<string, MockGeoJSONSource>
  layers: Map<string, Record<string, unknown>>
  sourceAddCalls: string[]
  layerAddCalls: string[]
  emit: (event: string, payload?: unknown) => void
  emitLayer: (event: string, layer: string, payload?: unknown) => void
}

interface MockMarkerInstance {
  element: HTMLElement
  removed: boolean
  lngLat: unknown
}

interface MockGeoJSONSource {
  data: unknown
  setDataCalls: unknown[]
  setData: (data: unknown) => Promise<void>
}

const maplibreState = vi.hoisted(() => ({
  maps: [] as unknown[],
  markers: [] as unknown[],
  workerUrls: [] as string[],
}))

vi.mock('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url', () => ({
  default: 'mock-maplibre-worker.js',
}))

vi.mock('maplibre-gl', () => {
  class MockMap {
    readonly handlers = new globalThis.Map<string, Set<EventHandler>>()
    readonly canvas = document.createElement('canvas')
    readonly styleCalls: unknown[] = []
    readonly jumpCalls: unknown[] = []
    readonly fitBoundsCalls: Array<{ bounds: unknown; options: unknown }> = []
    readonly flyToCalls: unknown[] = []
    readonly controls: Array<{
      control: unknown
      position: string | undefined
    }> = []
    readonly sources = new globalThis.Map<string, MockGeoJSONSource>()
    readonly layers = new globalThis.Map<string, Record<string, unknown>>()
    readonly sourceAddCalls: string[] = []
    readonly layerAddCalls: string[] = []
    readonly options: Record<string, unknown>
    removed = false

    constructor(options: Record<string, unknown>) {
      this.options = options
      maplibreState.maps.push(this)
    }

    addControl(control: unknown, position?: string) {
      this.controls.push({ control, position })
      return this
    }

    on(
      event: string,
      layerOrHandler: string | EventHandler,
      handler?: EventHandler,
    ) {
      const key =
        typeof layerOrHandler === 'string'
          ? `${event}:${layerOrHandler}`
          : event
      const actualHandler =
        typeof layerOrHandler === 'string' ? handler : layerOrHandler

      if (actualHandler === undefined) {
        return this
      }

      const handlers = this.handlers.get(key) ?? new Set<EventHandler>()
      handlers.add(actualHandler)
      this.handlers.set(key, handlers)
      return this
    }

    once(event: string, handler: EventHandler) {
      const onceHandler: EventHandler = (payload) => {
        this.off(event, onceHandler)
        handler(payload)
      }
      return this.on(event, onceHandler)
    }

    off(
      event: string,
      layerOrHandler: string | EventHandler,
      handler?: EventHandler,
    ) {
      const key =
        typeof layerOrHandler === 'string'
          ? `${event}:${layerOrHandler}`
          : event
      const actualHandler =
        typeof layerOrHandler === 'string' ? handler : layerOrHandler

      if (actualHandler !== undefined) {
        this.handlers.get(key)?.delete(actualHandler)
      }

      return this
    }

    emit(event: string, payload?: unknown) {
      for (const handler of [...(this.handlers.get(event) ?? [])]) {
        handler(payload)
      }
    }

    emitLayer(event: string, layer: string, payload?: unknown) {
      for (const handler of [
        ...(this.handlers.get(`${event}:${layer}`) ?? []),
      ]) {
        handler(payload)
      }
    }

    getCenter() {
      return { lng: 174.2, lat: -40.7 }
    }

    getZoom() {
      return 9
    }

    getBearing() {
      return 24
    }

    getPitch() {
      return 35
    }

    getCanvas() {
      return this.canvas
    }

    setStyle(style: unknown) {
      this.styleCalls.push(style)
      this.sources.clear()
      this.layers.clear()
      return this
    }

    addSource(id: string, source: Record<string, unknown>) {
      const geoJsonSource: MockGeoJSONSource = {
        data: source.data,
        setDataCalls: [],
        setData(data: unknown) {
          this.data = data
          this.setDataCalls.push(data)
          return Promise.resolve()
        },
      }
      this.sources.set(id, geoJsonSource)
      this.sourceAddCalls.push(id)
      return this
    }

    getSource(id: string) {
      return this.sources.get(id)
    }

    addLayer(layer: Record<string, unknown>) {
      const id = String(layer.id)
      this.layers.set(id, layer)
      this.layerAddCalls.push(id)
      return this
    }

    getLayer(id: string) {
      return this.layers.get(id)
    }

    jumpTo(camera: unknown) {
      this.jumpCalls.push(camera)
      return this
    }

    fitBounds(bounds: unknown, options: unknown) {
      this.fitBoundsCalls.push({ bounds, options })
      return this
    }

    flyTo(options: unknown) {
      this.flyToCalls.push(options)
      return this
    }

    resize() {
      return this
    }

    remove() {
      this.removed = true
    }
  }

  class MockMarker {
    readonly element: HTMLElement
    removed = false
    lngLat: unknown = null

    constructor(options: { element: HTMLElement }) {
      this.element = options.element
      maplibreState.markers.push(this)
    }

    setLngLat(lngLat: unknown) {
      this.lngLat = lngLat
      return this
    }

    addTo() {
      return this
    }

    remove() {
      this.removed = true
    }
  }

  class MockLngLatBounds {
    readonly coordinates: unknown[] = []

    extend(coordinate: unknown) {
      this.coordinates.push(coordinate)
      return this
    }
  }

  return {
    Map: MockMap,
    Marker: MockMarker,
    LngLatBounds: MockLngLatBounds,
    NavigationControl: class {},
    setWorkerUrl: (url: string) => maplibreState.workerUrls.push(url),
  }
})

const KNOWN_SPOT: SurfSpot = {
  id: 1,
  slug: 'piha',
  name: 'Piha',
  region: 'Auckland',
  latitude: -36.955,
  longitude: 174.469,
  spotType: 'KNOWN',
  visibility: 'PUBLIC',
}

const PRIVATE_SPOT: UserSpot = {
  id: 31,
  slug: 'secret-reef-a1b2c3d4',
  name: 'Secret Reef',
  region: 'West Coast',
  latitude: -41.2,
  longitude: 172.5,
  spotType: 'USER_CREATED',
  visibility: 'PRIVATE',
  createdAt: '2026-07-30T00:00:00Z',
  updatedAt: '2026-07-30T00:00:00Z',
}

function currentMap(): MockMapInstance {
  const map = maplibreState.maps.at(-1)

  if (map === undefined) {
    throw new Error('Expected a MapLibre map instance')
  }

  return map as MockMapInstance
}

function renderMap(
  overrides: Partial<Parameters<typeof SurfMap>[0]> = {},
) {
  const props: Parameters<typeof SurfMap>[0] = {
    backendStatus: 'connected',
    knownSpots: [KNOWN_SPOT],
    userSpots: [PRIVATE_SPOT],
    selectedSpot: PRIVATE_SPOT,
    showResultsRequest: 0,
    sidebarOpen: true,
    placementMode: false,
    pendingLocation: null,
    onSelectSpot: vi.fn(),
    onPlacementSelect: vi.fn(),
    ...overrides,
  }

  return { ...render(<SurfMap {...props} />), props }
}

beforeEach(() => {
  maplibreState.maps.length = 0
  maplibreState.markers.length = 0
  localStorage.clear()
  vi.stubEnv('VITE_LINZ_BASEMAPS_API_KEY', 'configured-test-key')
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  )
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    callback(0)
    return 1
  })
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined)
  vi.spyOn(console, 'info').mockImplementation(() => undefined)
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('SurfMap basemap modes', () => {
  it('starts in aerial mode with the New Zealand view and explicit worker', () => {
    renderMap()
    const map = currentMap()
    const style = map.options.style as {
      sources: Record<string, { tiles: string[] }>
    }

    expect(screen.getByRole('button', { name: 'Aerial' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(style.sources['linz-aerial'].tiles[0]).toContain(
      'api=configured-test-key',
    )
    expect(map.options).toMatchObject({
      center: [172.5, -41.2],
      zoom: 4.2,
      minZoom: 3.5,
      maxZoom: 22,
    })
    expect(map.options).not.toHaveProperty('bounds')
    expect(map.fitBoundsCalls).toEqual([
      {
        bounds: [
          [165.5, -48.5],
          [179.5, -33.5],
        ],
        options: {
          padding: {
            top: 76,
            right: 24,
            bottom: 32,
            left: 24,
          },
          duration: 0,
          maxZoom: 5.5,
        },
      },
    ])
    expect(maplibreState.workerUrls).toContain('mock-maplibre-worker.js')
  })

  it('keeps the MapLibre container filling its flex map region', () => {
    renderMap()

    const mapRegion = screen.getByRole('region', {
      name: 'Interactive New Zealand surf map',
    })
    const mapContainer = mapRegion.querySelector('.surf-map-container')

    expect(mapRegion).toHaveClass(
      'relative',
      'min-h-0',
      'min-w-0',
      'flex-1',
      'overflow-hidden',
    )
    expect(mapContainer).toBeInTheDocument()
  })

  it('groups backend status and basemap controls beside native navigation', async () => {
    const user = userEvent.setup()
    const rendered = renderMap()
    const map = currentMap()
    const toolbar = screen.getByTestId('map-toolbar')
    const basemap = within(toolbar).getByRole('group', { name: 'Basemap' })

    expect(toolbar).toHaveClass('map-overlay-toolbar', 'pointer-events-none')
    expect(toolbar).not.toHaveClass('top-16', 'right-3', 'z-50')
    expect(
      within(toolbar).getByRole('status', { name: 'Backend connected' }),
    ).toBeInTheDocument()
    expect(within(toolbar).getAllByText('Connected')).not.toHaveLength(0)
    expect(basemap).toHaveClass('pointer-events-auto')
    expect(toolbar.querySelector('.maplibregl-ctrl')).not.toBeInTheDocument()
    expect(map.controls).toEqual([
      expect.objectContaining({ position: 'top-right' }),
    ])

    await user.click(within(basemap).getByRole('button', {
      name: 'Topographic',
    }))
    expect(
      within(basemap).getByRole('button', { name: 'Topographic' }),
    ).toHaveAttribute('aria-pressed', 'true')

    rendered.rerender(
      <SurfMap
        {...rendered.props}
        backendStatus="unavailable"
        sidebarOpen={false}
      />,
    )

    expect(currentMap()).toBe(map)
    expect(map.controls).toHaveLength(1)
    expect(
      within(toolbar).getByRole('status', { name: 'Backend unavailable' }),
    ).toBeInTheDocument()
  })

  it('refits after sidebar layout changes without resetting a user-moved camera', () => {
    vi.useFakeTimers()

    try {
      const rendered = renderMap({ selectedSpot: null, sidebarOpen: true })
      const map = currentMap()

      expect(map.fitBoundsCalls).toHaveLength(1)

      rendered.rerender(
        <SurfMap {...rendered.props} sidebarOpen={false} />,
      )
      act(() => vi.advanceTimersByTime(220))
      expect(map.fitBoundsCalls).toHaveLength(2)

      act(() =>
        map.emit('movestart', {
          originalEvent: new MouseEvent('mousedown'),
        }),
      )
      rendered.rerender(
        <SurfMap {...rendered.props} sidebarOpen />,
      )
      act(() => vi.advanceTimersByTime(220))

      expect(map.fitBoundsCalls).toHaveLength(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it('restores topographic mode and safely falls back for invalid storage', () => {
    localStorage.setItem(BASEMAP_MODE_STORAGE_KEY, 'topographic')
    const firstRender = renderMap()

    expect(currentMap().options.style).toBe(
      'https://basemaps.linz.govt.nz/v1/styles/topographic-v2.json?api=configured-test-key',
    )
    firstRender.unmount()

    maplibreState.maps.length = 0
    localStorage.setItem(BASEMAP_MODE_STORAGE_KEY, 'unknown')
    renderMap()
    expect(currentMap().options.style).toEqual(
      expect.objectContaining({ name: 'LINZ Aerial Imagery' }),
    )
  })

  it('switches style in place while preserving camera, markers, and selection', async () => {
    const user = userEvent.setup()
    renderMap({
      pendingLocation: { latitude: -42.1, longitude: 171.3 },
    })
    const map = currentMap()

    act(() => map.emit('load'))
    const sourceBeforeSwitch = map.sources.get(SPOT_SOURCE_ID)
    const privateSourceBeforeSwitch = map.sources.get(PRIVATE_SPOT_SOURCE_ID)
    const sourceDataBeforeSwitch = sourceBeforeSwitch?.data as {
      features: Array<{ properties: { id: number; selected: boolean } }>
    }
    const haloLayer = map.layers.get(SPOT_HALO_LAYER_ID)
    const pointLayer = map.layers.get(SPOT_LAYER_ID)
    const privateHaloLayer = map.layers.get(PRIVATE_SPOT_HALO_LAYER_ID)
    const privatePointLayer = map.layers.get(PRIVATE_SPOT_LAYER_ID)
    const pendingMarkers = [...maplibreState.markers] as MockMarkerInstance[]
    expect(sourceDataBeforeSwitch.features).toHaveLength(1)
    const privateSourceDataBeforeSwitch = privateSourceBeforeSwitch?.data as {
      features: Array<{ properties: { id: number; selected: boolean } }>
    }
    expect(
      privateSourceDataBeforeSwitch.features.find(
        (feature) => feature.properties.id === PRIVATE_SPOT.id,
      )?.properties.selected,
    ).toBe(true)
    expect(haloLayer).toMatchObject({
      type: 'circle',
      source: SPOT_SOURCE_ID,
      paint: {
        'circle-color': [
          'case',
          ['boolean', ['get', 'selected'], false],
          '#f59e0b',
          '#020617',
        ],
      },
    })
    expect(pointLayer).toMatchObject({
      type: 'circle',
      source: SPOT_SOURCE_ID,
      paint: {
        'circle-color': '#22d3ee',
        'circle-stroke-color': '#ffffff',
      },
    })
    expect(privateHaloLayer).toMatchObject({
      type: 'circle',
      source: PRIVATE_SPOT_SOURCE_ID,
    })
    expect(privatePointLayer).toMatchObject({
      type: 'circle',
      source: PRIVATE_SPOT_SOURCE_ID,
      paint: {
        'circle-color': '#8b5cf6',
      },
    })
    expect(pendingMarkers).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Topographic' }))

    expect(maplibreState.maps).toHaveLength(1)
    expect(map.styleCalls).toEqual([
      'https://basemaps.linz.govt.nz/v1/styles/topographic-v2.json?api=configured-test-key',
    ])
    expect(screen.getByText('Loading topographic basemap…')).toBeInTheDocument()
    expect(map.sources.has(SPOT_SOURCE_ID)).toBe(false)
    expect(map.sources.has(PRIVATE_SPOT_SOURCE_ID)).toBe(false)
    expect(maplibreState.markers).toHaveLength(1)
    expect(pendingMarkers[0].removed).toBe(false)

    act(() => map.emit('style.load'))

    const restoredSource = map.sources.get(SPOT_SOURCE_ID)
    const restoredPrivateSource = map.sources.get(PRIVATE_SPOT_SOURCE_ID)
    const restoredData = restoredSource?.data as {
      features: Array<{ properties: { id: number; selected: boolean } }>
    }
    expect(
      screen.queryByText('Loading topographic basemap…'),
    ).not.toBeInTheDocument()
    expect(map.jumpCalls).toEqual([
      {
        center: [174.2, -40.7],
        zoom: 9,
        bearing: 24,
        pitch: 35,
      },
    ])
    expect(map.fitBoundsCalls).toHaveLength(1)
    expect(restoredData.features).toHaveLength(1)
    const restoredPrivateData = restoredPrivateSource?.data as {
      features: Array<{ properties: { id: number; selected: boolean } }>
    }
    expect(
      restoredPrivateData.features.find(
        (feature) => feature.properties.id === PRIVATE_SPOT.id,
      )?.properties.selected,
    ).toBe(true)
    expect(map.sourceAddCalls.filter((id) => id === SPOT_SOURCE_ID)).toHaveLength(
      2,
    )
    expect(
      map.layerAddCalls.filter((id) => id === SPOT_HALO_LAYER_ID),
    ).toHaveLength(2)
    expect(
      map.layerAddCalls.filter((id) => id === SPOT_LAYER_ID),
    ).toHaveLength(2)
    expect(map.handlers.get(`click:${SPOT_LAYER_ID}`)?.size).toBe(1)
    expect(map.handlers.get(`mouseenter:${SPOT_LAYER_ID}`)?.size).toBe(1)
    expect(map.handlers.get(`mouseleave:${SPOT_LAYER_ID}`)?.size).toBe(1)
    expect(map.handlers.get(`click:${PRIVATE_SPOT_LAYER_ID}`)?.size).toBe(1)
    expect(map.handlers.get(`mouseenter:${PRIVATE_SPOT_LAYER_ID}`)?.size).toBe(1)
    expect(map.handlers.get(`mouseleave:${PRIVATE_SPOT_LAYER_ID}`)?.size).toBe(1)
    expect(
      screen.getByRole('button', { name: 'Topographic' }),
    ).toHaveAttribute('aria-pressed', 'true')
    expect(localStorage.getItem(BASEMAP_MODE_STORAGE_KEY)).toBe('topographic')
  })

  it('renders and restores 100 known spots without creating HTML markers', async () => {
    const user = userEvent.setup()
    const knownSpots = Array.from({ length: 100 }, (_, index) => ({
      ...KNOWN_SPOT,
      id: index + 1,
      slug: `known-spot-${index + 1}`,
      name: `Known Spot ${index + 1}`,
      latitude: -34 - index * 0.1,
      longitude: 166 + index * 0.1,
    }))

    renderMap({ knownSpots, userSpots: [], selectedSpot: null })
    const map = currentMap()
    act(() => map.emit('load'))

    const initialData = map.sources.get(SPOT_SOURCE_ID)?.data as {
      features: Array<{ properties: { id: number } }>
    }
    expect(initialData.features).toHaveLength(100)
    expect(maplibreState.markers).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Topographic' }))
    act(() => map.emit('style.load'))

    const restoredData = map.sources.get(SPOT_SOURCE_ID)?.data as {
      features: Array<{ properties: { id: number } }>
    }
    expect(restoredData.features).toHaveLength(100)
    expect(restoredData.features.at(-1)?.properties.id).toBe(100)
    expect(maplibreState.maps).toHaveLength(1)
    expect(maplibreState.markers).toHaveLength(0)
    expect(map.handlers.get(`click:${SPOT_LAYER_ID}`)?.size).toBe(1)
  })

  it('selects the correct spot from a layer feature click', () => {
    const onSelectSpot = vi.fn()
    renderMap({ onSelectSpot })
    const map = currentMap()
    const preventDefault = vi.fn()

    act(() => map.emit('load'))
    act(() =>
      map.emitLayer('click', PRIVATE_SPOT_LAYER_ID, {
        features: [{ properties: { id: PRIVATE_SPOT.id } }],
        preventDefault,
      }),
    )

    expect(preventDefault).toHaveBeenCalledOnce()
    expect(onSelectSpot).toHaveBeenCalledWith(PRIVATE_SPOT)
  })

  it('shows a pointer cursor while hovering a spot layer feature', () => {
    renderMap()
    const map = currentMap()

    act(() => map.emit('load'))
    act(() => map.emitLayer('mouseenter', SPOT_LAYER_ID))
    expect(map.canvas.style.cursor).toBe('pointer')

    act(() => map.emitLayer('mouseleave', SPOT_LAYER_ID))
    expect(map.canvas.style.cursor).toBe('')
  })

  it('does not also place a spot when an existing layer feature is clicked', () => {
    const onSelectSpot = vi.fn()
    const onPlacementSelect = vi.fn()
    renderMap({
      onPlacementSelect,
      onSelectSpot,
      placementMode: true,
    })
    const map = currentMap()
    const mapEvent = {
      defaultPrevented: false,
      features: [{ properties: { id: KNOWN_SPOT.id } }],
      lngLat: { lng: 174.469, lat: -36.955 },
      preventDefault() {
        this.defaultPrevented = true
      },
    }

    act(() => map.emit('load'))
    act(() => map.emitLayer('click', SPOT_LAYER_ID, mapEvent))
    act(() => map.emit('click', mapEvent))

    expect(onSelectSpot).toHaveBeenCalledWith(KNOWN_SPOT)
    expect(onPlacementSelect).not.toHaveBeenCalled()
  })

  it('updates the existing spot source without recreating the map', () => {
    const rendered = renderMap({ selectedSpot: null })
    const map = currentMap()

    act(() => map.emit('load'))
    const source = map.sources.get(SPOT_SOURCE_ID)
    const privateSource = map.sources.get(PRIVATE_SPOT_SOURCE_ID)

    if (source === undefined) {
      throw new Error('Expected the spot GeoJSON source')
    }
    const privateSetDataCount = privateSource?.setDataCalls.length ?? 0

    const updatedKnownSpot = {
      ...KNOWN_SPOT,
      name: 'Updated Piha',
      longitude: 174.5,
    }
    rendered.rerender(
      <SurfMap
        {...rendered.props}
        knownSpots={[updatedKnownSpot]}
      />,
    )

    const latestData = source.setDataCalls.at(-1) as {
      features: Array<{
        geometry: { coordinates: [number, number] }
        properties: { id: number; name: string }
      }>
    }
    expect(maplibreState.maps).toHaveLength(1)
    expect(source.setDataCalls.length).toBeGreaterThan(0)
    expect(privateSource?.setDataCalls).toHaveLength(privateSetDataCount)
    expect(
      latestData.features.find(
        (feature) => feature.properties.id === KNOWN_SPOT.id,
      ),
    ).toMatchObject({
      geometry: {
        coordinates: [174.5, KNOWN_SPOT.latitude],
      },
      properties: {
        name: 'Updated Piha',
      },
    })
  })

  it('reframes only for explicit one-result and multi-result requests', () => {
    const secondKnownSpot: SurfSpot = {
      ...KNOWN_SPOT,
      id: 2,
      slug: 'makorori-point',
      name: 'Makorori Point',
      latitude: -38.65,
      longitude: 178.14,
    }
    const rendered = renderMap({
      knownSpots: [KNOWN_SPOT],
      selectedSpot: null,
    })
    const map = currentMap()

    act(() => map.emit('load'))
    rendered.rerender(
      <SurfMap {...rendered.props} showResultsRequest={1} />,
    )

    expect(map.flyToCalls).toEqual([
      expect.objectContaining({
        center: [KNOWN_SPOT.longitude, KNOWN_SPOT.latitude],
        zoom: 11,
      }),
    ])

    rendered.rerender(
      <SurfMap
        {...rendered.props}
        knownSpots={[KNOWN_SPOT, secondKnownSpot]}
        showResultsRequest={1}
      />,
    )
    expect(map.flyToCalls).toHaveLength(1)
    expect(map.fitBoundsCalls).toHaveLength(1)

    rendered.rerender(
      <SurfMap
        {...rendered.props}
        knownSpots={[KNOWN_SPOT, secondKnownSpot]}
        showResultsRequest={2}
      />,
    )

    expect(map.fitBoundsCalls).toHaveLength(2)
    expect(map.fitBoundsCalls[1].bounds).toMatchObject({
      coordinates: [
        [KNOWN_SPOT.longitude, KNOWN_SPOT.latitude],
        [secondKnownSpot.longitude, secondKnownSpot.latitude],
      ],
    })
    expect(map.fitBoundsCalls[1].options).toMatchObject({
      duration: 1000,
      maxZoom: 11,
      bearing: 24,
      pitch: 35,
    })
  })

  it('keeps the temporary HTML marker root free of transform animation', () => {
    renderMap({
      pendingLocation: { latitude: -42.1, longitude: 171.3 },
    })
    const map = currentMap()

    act(() => map.emit('load'))

    const markers = maplibreState.markers as MockMarkerInstance[]
    expect(markers).toHaveLength(1)
    expect(markers[0].lngLat).toEqual([171.3, -42.1])
    expect(markers[0].element.style.transition).toBe('none')
    expect(markers[0].element.style.willChange).toBe('transform')
    expect(markers[0].element).toHaveClass('surf-marker-root')
    expect(markers[0].element.firstElementChild).toHaveClass(
      'surf-marker-visual',
      'surf-marker-visual--pending',
    )
    expect(
      (markers[0].element.firstElementChild as HTMLElement).style.transition,
    ).toContain('transform 150ms ease')

    act(() =>
      map.emit('movestart', {
        originalEvent: new MouseEvent('mousedown'),
      }),
    )
    act(() => map.emit('move'))

    expect(markers[0].removed).toBe(false)
    expect(markers[0].lngLat).toEqual([171.3, -42.1])
    expect(markers[0].element.style.transition).toBe('none')
  })

  it('keeps placement click handling active across a style change', async () => {
    const user = userEvent.setup()
    const onPlacementSelect = vi.fn()
    renderMap({ placementMode: true, onPlacementSelect })
    const map = currentMap()

    act(() => map.emit('load'))
    expect(map.canvas.style.cursor).toBe('crosshair')

    await user.click(screen.getByRole('button', { name: 'Topographic' }))
    act(() => map.emit('style.load'))
    act(() =>
      map.emit('click', {
        lngLat: { lng: 171.3, lat: -42.1 },
      }),
    )

    expect(onPlacementSelect).toHaveBeenCalledWith({
      latitude: -42.1,
      longitude: 171.3,
    })
    expect(maplibreState.markers).toHaveLength(0)
  })

  it('does not leave duplicate live maps during StrictMode setup', () => {
    const { unmount } = render(
      <StrictMode>
        <SurfMap
          backendStatus="connected"
          onPlacementSelect={vi.fn()}
          onSelectSpot={vi.fn()}
          pendingLocation={null}
          placementMode={false}
          selectedSpot={null}
          showResultsRequest={0}
          sidebarOpen
          knownSpots={[KNOWN_SPOT]}
          userSpots={[PRIVATE_SPOT]}
        />
      </StrictMode>,
    )

    expect(
      (maplibreState.maps as MockMapInstance[]).filter((map) => !map.removed),
    ).toHaveLength(1)
    unmount()
    expect(
      (maplibreState.maps as MockMapInstance[]).filter((map) => !map.removed),
    ).toHaveLength(0)
  })

  it('renders a useful configuration error without exposing a key', () => {
    vi.stubEnv('VITE_LINZ_BASEMAPS_API_KEY', '')
    renderMap()

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Set VITE_LINZ_BASEMAPS_API_KEY in frontend/.env.local and restart Vite.',
    )
    expect(screen.getByRole('alert')).not.toHaveTextContent(
      'configured-test-key',
    )
    expect(maplibreState.maps).toHaveLength(0)
  })

  it('keeps a single failed tile nonfatal after the map is usable', () => {
    renderMap()
    const map = currentMap()

    act(() => map.emit('load'))
    act(() =>
      map.emit('error', {
        error: new Error(
          'Tile request failed for api=configured-test-key',
        ),
        sourceId: 'linz-aerial',
        tile: {},
      }),
    )

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(console.warn).toHaveBeenCalledWith(
      'MapLibre basemap resource warning',
    )
    expect(console.error).not.toHaveBeenCalled()
    expect(
      screen.queryByText('Loading New Zealand surf map…'),
    ).not.toBeInTheDocument()
  })

  it('keeps the selector above and clickable through a fatal Topographic error', async () => {
    const user = userEvent.setup()
    localStorage.setItem(BASEMAP_MODE_STORAGE_KEY, 'topographic')
    renderMap()
    const map = currentMap()

    act(() =>
      map.emit('error', {
        error: new Error('Topographic style failed'),
      }),
    )

    const selector = screen.getByRole('group', { name: 'Basemap' })
    const alert = screen.getByRole('alert')
    expect(selector).toBeVisible()
    expect(selector.closest('[data-testid="map-toolbar"]')).toHaveClass(
      'z-40',
    )
    expect(alert).toHaveClass('pointer-events-none', 'z-30')
    expect(alert).toHaveTextContent(
      'Topographic basemap data could not be loaded.',
    )
    expect(
      screen.getByRole('button', { name: 'Retry current mode' }),
    ).toBeEnabled()
    expect(
      screen.getByRole('button', { name: 'Switch to Aerial' }),
    ).toBeEnabled()
    expect(localStorage.getItem(BASEMAP_MODE_STORAGE_KEY)).toBe('topographic')

    await user.click(screen.getByRole('button', { name: 'Aerial' }))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Loading aerial basemap…')).toBeInTheDocument()
    expect(map.styleCalls.at(-1)).toEqual(
      expect.objectContaining({ name: 'LINZ Aerial Imagery' }),
    )
  })

  it('recovers from failed Topographic by switching to Aerial in place', async () => {
    const user = userEvent.setup()
    localStorage.setItem(BASEMAP_MODE_STORAGE_KEY, 'topographic')
    renderMap()
    const map = currentMap()

    act(() =>
      map.emit('error', {
        error: new Error('Topographic style failed'),
      }),
    )
    await user.click(screen.getByRole('button', { name: 'Switch to Aerial' }))

    expect(maplibreState.maps).toHaveLength(1)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Loading aerial basemap…')).toBeInTheDocument()

    act(() => map.emit('style.load'))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Loading aerial basemap…'),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Aerial' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(localStorage.getItem(BASEMAP_MODE_STORAGE_KEY)).toBe('aerial')
  })

  it('updates the failure when Aerial and then replacement Topographic fail', async () => {
    const user = userEvent.setup()
    renderMap()
    const map = currentMap()

    act(() =>
      map.emit('error', {
        error: new Error('LINZ Aerial style failed'),
      }),
    )
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Aerial basemap data could not be loaded.',
    )

    await user.click(
      screen.getByRole('button', { name: 'Switch to Topographic' }),
    )

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Loading topographic basemap…')).toBeInTheDocument()

    act(() =>
      map.emit('error', {
        error: new Error('Topographic style failed'),
      }),
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Topographic basemap data could not be loaded.',
    )
    expect(
      screen.getByRole('button', { name: 'Switch to Aerial' }),
    ).toBeEnabled()
    expect(localStorage.getItem(BASEMAP_MODE_STORAGE_KEY)).toBe('topographic')
  })

  it('retries the selected mode and clears its failure only after success', async () => {
    const user = userEvent.setup()
    renderMap()
    const map = currentMap()

    act(() =>
      map.emit('error', {
        error: new Error('LINZ Aerial style failed'),
      }),
    )
    await user.click(
      screen.getByRole('button', { name: 'Retry current mode' }),
    )

    expect(map.styleCalls).toHaveLength(1)
    expect(map.styleCalls[0]).toEqual(
      expect.objectContaining({ name: 'LINZ Aerial Imagery' }),
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Loading aerial basemap…')).toBeInTheDocument()

    act(() => map.emit('style.load'))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Loading aerial basemap…'),
    ).not.toBeInTheDocument()
  })

  it('ignores an identifiable stale error from the previous style request', async () => {
    const user = userEvent.setup()
    renderMap()
    const map = currentMap()

    act(() => map.emit('load'))
    await user.click(screen.getByRole('button', { name: 'Topographic' }))
    await user.click(screen.getByRole('button', { name: 'Aerial' }))

    act(() =>
      map.emit('error', {
        error: new Error('Topographic style request failed'),
      }),
    )

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(console.warn).toHaveBeenCalledWith(
      'MapLibre basemap resource warning',
    )
    expect(screen.getByText('Loading aerial basemap…')).toBeInTheDocument()

    act(() => map.emit('style.load'))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Aerial' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})
