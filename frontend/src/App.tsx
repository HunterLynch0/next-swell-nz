import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { getHealth } from './api/health'
import { getSpots } from './api/spots'
import { ApiError } from './api/client'
import { Sidebar } from './components/Sidebar'
import { SpotDetails } from './components/SpotDetails'
import { SurfMap } from './features/map/SurfMap'
import { AuthPanel } from './features/auth/AuthPanel'
import { useAuth } from './features/auth/useAuth'
import { useFavourites } from './features/favourites/useFavourites'
import {
  clearPrivateForecastQueries,
  useSpotForecast,
} from './features/forecast/useSpotForecast'
import type {
  DisplaySpot,
  UserSpot,
} from './features/spots/types'
import {
  createUserSpot,
  deleteUserSpot,
  updateUserSpot,
} from './features/userSpots/api'
import type {
  UserSpotInput,
  UserSpotUpdate,
} from './features/userSpots/api'
import { UserSpotForm } from './features/userSpots/UserSpotForm'
import { useUserSpots } from './features/userSpots/useUserSpots'

interface MapLocation {
  latitude: number
  longitude: number
}

function mutationMessage(error: unknown, action: string): string {
  if (error instanceof ApiError) {
    const fieldMessages = Object.values(error.fields ?? {})

    if (fieldMessages.length > 0) {
      return fieldMessages.join(' ')
    }

    return error.message
  }

  return `${action} could not be saved. Check your connection and try again.`
}

function changedUserSpotFields(
  spot: UserSpot,
  input: UserSpotInput,
): UserSpotUpdate {
  const update: UserSpotUpdate = {}

  if (input.name !== spot.name) {
    update.name = input.name
  }
  if (input.region !== spot.region) {
    update.region = input.region
  }
  if (input.latitude !== spot.latitude) {
    update.latitude = input.latitude
  }
  if (input.longitude !== spot.longitude) {
    update.longitude = input.longitude
  }

  return update
}

function App() {
  const queryClient = useQueryClient()
  const [selectedSpotId, setSelectedSpotId] = useState<number | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(
    () =>
      typeof window.matchMedia !== 'function' ||
      !window.matchMedia('(max-width: 767px)').matches,
  )
  const [isPlacementMode, setIsPlacementMode] = useState(false)
  const [pendingLocation, setPendingLocation] = useState<MapLocation | null>(null)
  const [editingSpotId, setEditingSpotId] = useState<number | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [updateError, setUpdateError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const {
    user,
    token,
    openAuthPanel,
  } = useAuth()
  const userSpotQueryKey = useMemo(
    () => ['user-spots', user?.id] as const,
    [user?.id],
  )
  const healthQuery = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    retry: false,
  })
  const spotsQuery = useQuery({
    queryKey: ['spots'],
    queryFn: getSpots,
    retry: false,
  })
  const userSpotsQuery = useUserSpots({ user, token })
  const spots = useMemo(
    () => spotsQuery.data ?? [],
    [spotsQuery.data],
  )
  const userSpots = useMemo(
    () => (user !== null && token !== null ? (userSpotsQuery.data ?? []) : []),
    [token, user, userSpotsQuery.data],
  )
  const displaySpots = useMemo<DisplaySpot[]>(
    () => [...spots, ...userSpots],
    [spots, userSpots],
  )
  const { starredSpotIds, toggleStarredSpot, error: favouriteError } =
    useFavourites({ spots, user, token })
  const selectedSpot =
    displaySpots.find((spot) => spot.id === selectedSpotId) ?? null
  const editingSpot =
    userSpots.find((spot) => spot.id === editingSpotId) ?? null
  const forecastQuery = useSpotForecast(selectedSpot, token)

  const createMutation = useMutation({
    mutationFn: (input: UserSpotInput) => {
      if (token === null) {
        throw new Error('Authentication is required')
      }

      return createUserSpot(token, input)
    },
    onMutate: () => setCreateError(null),
    onSuccess: (createdSpot) => {
      queryClient.setQueryData<UserSpot[]>(
        userSpotQueryKey,
        (current = []) =>
          [...current, createdSpot].sort((left, right) =>
            left.name.localeCompare(right.name),
          ),
      )
      void queryClient.invalidateQueries({ queryKey: userSpotQueryKey })
      setPendingLocation(null)
      setIsPlacementMode(false)
      setSelectedSpotId(createdSpot.id)
    },
    onError: (error) =>
      setCreateError(mutationMessage(error, 'Your private spot')),
  })

  const updateMutation = useMutation({
    mutationFn: ({ spotId, input }: { spotId: number; input: UserSpotUpdate }) => {
      if (token === null) {
        throw new Error('Authentication is required')
      }

      return updateUserSpot(token, spotId, input)
    },
    onMutate: () => setUpdateError(null),
    onSuccess: async (updatedSpot) => {
      queryClient.setQueryData<UserSpot[]>(
        userSpotQueryKey,
        (current = []) =>
          current
            .map((spot) => (spot.id === updatedSpot.id ? updatedSpot : spot))
            .sort((left, right) => left.name.localeCompare(right.name)),
      )
      await queryClient.invalidateQueries({ queryKey: userSpotQueryKey })
    },
    onError: (error) =>
      setUpdateError(mutationMessage(error, 'Your changes')),
  })

  const deleteMutation = useMutation({
    mutationFn: (spotId: number) => {
      if (token === null) {
        throw new Error('Authentication is required')
      }

      return deleteUserSpot(token, spotId)
    },
    onMutate: () => setDeleteError(null),
    onSuccess: (_result, deletedSpotId) => {
      queryClient.setQueryData<UserSpot[]>(
        userSpotQueryKey,
        (current = []) => current.filter((spot) => spot.id !== deletedSpotId),
      )
      void queryClient.invalidateQueries({ queryKey: userSpotQueryKey })
      setSelectedSpotId(null)
      setEditingSpotId(null)
    },
    onError: (error) =>
      setDeleteError(mutationMessage(error, 'This deletion')),
  })

  const cancelSpotWorkflow = useCallback(() => {
    setIsPlacementMode(false)
    setPendingLocation(null)
    setEditingSpotId(null)
    setCreateError(null)
    setUpdateError(null)
  }, [])

  useEffect(() => {
    if (user === null) {
      cancelSpotWorkflow()
      setSelectedSpotId((spotId) =>
        spots.some((spot) => spot.id === spotId) ? spotId : null,
      )
    }
  }, [cancelSpotWorkflow, spots, user])

  useEffect(() => {
    if (token === null) {
      clearPrivateForecastQueries(queryClient)
    }
  }, [queryClient, token])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === 'Escape' &&
        (isPlacementMode || pendingLocation !== null || editingSpotId !== null)
      ) {
        cancelSpotWorkflow()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    cancelSpotWorkflow,
    editingSpotId,
    isPlacementMode,
    pendingLocation,
  ])

  const handleSelectSpot = useCallback((spot: DisplaySpot) => {
    cancelSpotWorkflow()
    setDeleteError(null)
    setSelectedSpotId(spot.id)

    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 767px)').matches
    ) {
      setSidebarOpen(false)
    }
  }, [cancelSpotWorkflow])

  const handleAddSpot = useCallback(() => {
    if (user === null || token === null) {
      openAuthPanel()
      return
    }

    setSelectedSpotId(null)
    setEditingSpotId(null)
    setPendingLocation(null)
    setCreateError(null)
    setIsPlacementMode(true)
    setSidebarOpen(false)
  }, [openAuthPanel, token, user])

  const handlePlacementSelect = useCallback((location: MapLocation) => {
    setPendingLocation(location)
    setIsPlacementMode(false)
  }, [])

  const handleEditSpot = useCallback((spot: UserSpot) => {
    setDeleteError(null)
    setUpdateError(null)
    setEditingSpotId(spot.id)
  }, [])

  const handleUpdateSpot = useCallback(
    async (input: UserSpotInput) => {
      if (editingSpot === null) {
        return
      }

      const update = changedUserSpotFields(editingSpot, input)

      if (Object.keys(update).length === 0) {
        setEditingSpotId(null)
        return
      }

      try {
        const updatedSpot = await updateMutation.mutateAsync({
          spotId: editingSpot.id,
          input: update,
        })
        setSelectedSpotId(updatedSpot.id)
        setEditingSpotId(null)
      } catch {
        // The mutation error is rendered in the still-open edit form.
      }
    },
    [editingSpot, updateMutation],
  )

  const userSpotsState =
    userSpotsQuery.isPending
      ? 'loading'
      : userSpotsQuery.isError
        ? 'error'
        : 'success'

  return (
    <div className="relative flex h-screen min-h-0 min-w-0 overflow-hidden bg-slate-950 text-slate-100">
      <Sidebar
        isAuthenticated={user !== null}
        isOpen={sidebarOpen}
        knownSpotsEmptyMessage={
          spotsQuery.isPending
            ? 'Loading known surf spots…'
            : spotsQuery.isError
              ? 'Known surf spots are unavailable.'
              : 'No known surf spots are available.'
        }
        onAddSpot={handleAddSpot}
        onRetryUserSpots={() => void userSpotsQuery.refetch()}
        onSelectSpot={handleSelectSpot}
        onToggleOpen={() => setSidebarOpen((isOpen) => !isOpen)}
        onToggleStarred={toggleStarredSpot}
        selectedSpotId={selectedSpotId}
        spots={spots}
        starredSpotIds={starredSpotIds}
        userSpots={userSpots}
        userSpotsState={userSpotsState}
      />

      <main className="relative flex min-h-0 min-w-0 flex-1">
        <AuthPanel />

        <SurfMap
          onPlacementSelect={handlePlacementSelect}
          onSelectSpot={handleSelectSpot}
          pendingLocation={pendingLocation}
          placementMode={isPlacementMode}
          selectedSpot={selectedSpot}
          sidebarOpen={sidebarOpen}
          spots={displaySpots}
        />

        {spotsQuery.isPending && (
          <div
            className="pointer-events-none absolute inset-x-4 top-20 z-20 mx-auto max-w-sm rounded-xl border border-cyan-200/15 bg-slate-950/90 px-4 py-3 text-center text-sm text-slate-200 shadow-xl"
            role="status"
          >
            Loading known surf spots…
          </div>
        )}

        {spotsQuery.isError && (
          <div
            className="absolute inset-x-4 top-20 z-20 mx-auto max-w-sm rounded-xl border border-rose-300/20 bg-slate-950/94 p-4 text-center shadow-xl"
            role="alert"
          >
            <p className="text-sm font-medium text-slate-100">
              Known surf spots could not be loaded.
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Check the backend connection and try again.
            </p>
            <button
              className="mt-3 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-white hover:bg-white/10"
              onClick={() => void spotsQuery.refetch()}
              type="button"
            >
              Retry loading spots
            </button>
          </div>
        )}

        {spotsQuery.isSuccess && spots.length === 0 && (
          <div
            className="pointer-events-none absolute inset-x-4 top-20 z-20 mx-auto max-w-sm rounded-xl border border-white/15 bg-slate-950/90 px-4 py-3 text-center text-sm text-slate-300 shadow-xl"
            role="status"
          >
            No public known surf spots are available.
          </div>
        )}

        {favouriteError !== null && (
          <div
            className="absolute inset-x-4 top-20 z-30 mx-auto max-w-sm rounded-xl border border-rose-300/20 bg-slate-950/94 p-3 text-center text-xs text-rose-200 shadow-xl"
            role="alert"
          >
            {favouriteError}
          </div>
        )}

        <div
          aria-live="polite"
          className="absolute top-4 right-14 z-20 flex items-center gap-2 rounded-full border border-white/15 bg-slate-950/88 px-3 py-2 text-xs text-slate-200 shadow-lg backdrop-blur md:right-16"
          role="status"
        >
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${
              healthQuery.isPending
                ? 'animate-pulse bg-amber-300'
                : healthQuery.isError
                  ? 'bg-rose-400'
                  : 'bg-emerald-400'
            }`}
          />
          {healthQuery.isPending
            ? 'Checking backend…'
            : healthQuery.isError
              ? 'Backend unavailable'
              : 'Backend connected'}
        </div>

        {pendingLocation !== null && (
          <UserSpotForm
            heading="Name your new spot"
            initialValue={{
              name: '',
              region: '',
              latitude: pendingLocation.latitude,
              longitude: pendingLocation.longitude,
            }}
            isSubmitting={createMutation.isPending}
            onCancel={cancelSpotWorkflow}
            onSubmit={(input) => createMutation.mutate(input)}
            requestError={createError}
            submitLabel="Save private spot"
          />
        )}

        {editingSpot !== null && (
          <UserSpotForm
            heading={`Edit ${editingSpot.name}`}
            initialValue={{
              name: editingSpot.name,
              region: editingSpot.region,
              latitude: editingSpot.latitude,
              longitude: editingSpot.longitude,
            }}
            isSubmitting={updateMutation.isPending}
            onCancel={() => {
              setEditingSpotId(null)
              setUpdateError(null)
            }}
            onSubmit={(input) => void handleUpdateSpot(input)}
            requestError={updateError}
            submitLabel="Save changes"
          />
        )}

        {selectedSpot !== null && editingSpot === null && pendingLocation === null && (
          <SpotDetails
            deleteError={deleteError}
            forecast={forecastQuery.data}
            forecastError={
              forecastQuery.error instanceof ApiError
                ? forecastQuery.error.message
                : forecastQuery.isError
                  ? 'Live forecast data could not be loaded.'
                  : null
            }
            forecastState={
              forecastQuery.isPending
                ? 'loading'
                : forecastQuery.isError
                  ? 'error'
                  : 'success'
            }
            isDeleting={deleteMutation.isPending}
            isStarred={starredSpotIds.has(selectedSpot.id)}
            key={selectedSpot.id}
            onClose={() => setSelectedSpotId(null)}
            onDelete={(spot) => deleteMutation.mutate(spot.id)}
            onEdit={handleEditSpot}
            onToggleStarred={() => {
              if (selectedSpot.spotType === 'KNOWN') {
                toggleStarredSpot(selectedSpot.id)
              }
            }}
            onRetryForecast={() => void forecastQuery.refetch()}
            spot={selectedSpot}
          />
        )}
      </main>
    </div>
  )
}

export default App
