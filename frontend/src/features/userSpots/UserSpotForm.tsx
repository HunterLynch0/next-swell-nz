import { useState } from 'react'
import type { FormEvent } from 'react'
import type { UserSpotInput } from './api'

interface UserSpotFormProps {
  heading: string
  initialValue: UserSpotInput
  submitLabel: string
  isSubmitting: boolean
  requestError: string | null
  onCancel: () => void
  onSubmit: (input: UserSpotInput) => void
}

interface FormErrors {
  name?: string
  latitude?: string
  longitude?: string
}

function validate(input: UserSpotInput): FormErrors {
  const errors: FormErrors = {}
  const nameLength = input.name.trim().length

  if (nameLength < 2 || nameLength > 150) {
    errors.name = 'Name must be between 2 and 150 characters.'
  }
  if (!Number.isFinite(input.latitude) || input.latitude < -90 || input.latitude > 90) {
    errors.latitude = 'Latitude must be between -90 and 90.'
  }
  if (
    !Number.isFinite(input.longitude) ||
    input.longitude < -180 ||
    input.longitude > 180
  ) {
    errors.longitude = 'Longitude must be between -180 and 180.'
  }

  return errors
}

export function UserSpotForm({
  heading,
  initialValue,
  submitLabel,
  isSubmitting,
  requestError,
  onCancel,
  onSubmit,
}: UserSpotFormProps) {
  const [name, setName] = useState(initialValue.name)
  const [region, setRegion] = useState(initialValue.region)
  const [latitude, setLatitude] = useState(String(initialValue.latitude))
  const [longitude, setLongitude] = useState(String(initialValue.longitude))
  const [errors, setErrors] = useState<FormErrors>({})

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const input: UserSpotInput = {
      name: name.trim(),
      region: region.trim(),
      latitude: Number(latitude),
      longitude: Number(longitude),
    }
    const nextErrors = validate(input)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length === 0) {
      onSubmit(input)
    }
  }

  return (
    <aside
      aria-label={heading}
      className="absolute right-3 bottom-3 left-3 z-30 max-h-[min(38rem,78vh)] overflow-y-auto rounded-2xl border border-cyan-200/20 bg-slate-950/96 p-5 shadow-2xl backdrop-blur md:right-5 md:bottom-5 md:left-auto md:w-[23rem]"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300">
        Private surf spot
      </p>
      <h2 className="mt-1 text-xl font-semibold text-white">{heading}</h2>
      <p className="mt-2 text-xs leading-5 text-slate-400">
        Only your signed-in account can see this marker.
      </p>

      <form className="mt-5 space-y-4" noValidate onSubmit={handleSubmit}>
        <label className="block text-xs text-slate-300">
          Name
          <input
            aria-describedby={errors.name === undefined ? undefined : 'spot-name-error'}
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/50"
            disabled={isSubmitting}
            onChange={(event) => setName(event.target.value)}
            value={name}
          />
          {errors.name !== undefined && (
            <span className="mt-1 block text-rose-300" id="spot-name-error">
              {errors.name}
            </span>
          )}
        </label>

        <label className="block text-xs text-slate-300">
          Region <span className="text-slate-500">(optional)</span>
          <input
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/50"
            disabled={isSubmitting}
            maxLength={150}
            onChange={(event) => setRegion(event.target.value)}
            value={region}
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs text-slate-300">
            Latitude
            <input
              aria-describedby={
                errors.latitude === undefined ? undefined : 'spot-latitude-error'
              }
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/50"
              disabled={isSubmitting}
              inputMode="decimal"
              onChange={(event) => setLatitude(event.target.value)}
              value={latitude}
            />
            {errors.latitude !== undefined && (
              <span className="mt-1 block text-rose-300" id="spot-latitude-error">
                {errors.latitude}
              </span>
            )}
          </label>
          <label className="block text-xs text-slate-300">
            Longitude
            <input
              aria-describedby={
                errors.longitude === undefined ? undefined : 'spot-longitude-error'
              }
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/50"
              disabled={isSubmitting}
              inputMode="decimal"
              onChange={(event) => setLongitude(event.target.value)}
              value={longitude}
            />
            {errors.longitude !== undefined && (
              <span className="mt-1 block text-rose-300" id="spot-longitude-error">
                {errors.longitude}
              </span>
            )}
          </label>
        </div>

        {requestError !== null && (
          <p
            className="rounded-xl border border-rose-300/20 bg-rose-400/10 p-3 text-xs text-rose-200"
            role="alert"
          >
            {requestError}
          </p>
        )}

        <div className="flex gap-3">
          <button
            className="flex-1 rounded-xl border border-white/15 px-4 py-2.5 text-sm text-slate-200 hover:bg-white/5"
            disabled={isSubmitting}
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>
          <button
            className="flex-1 rounded-xl bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950 disabled:cursor-wait disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? 'Saving…' : submitLabel}
          </button>
        </div>
      </form>
    </aside>
  )
}
