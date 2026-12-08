'use client'

import { useEffect, useRef, useState } from 'react'
import { HandHeart } from 'lucide-react'
import { EntryList } from '../entry-editor'
import { SectionCard } from '../section-card'
import type { Volunteering } from '../../shared/types'
import { compareOptionalDatesDescending } from '../../shared/date-sort'
import { Checkbox, Field, MonthYearInput, TextArea, TextInput, formatDuration, formatRange, newTempId, orNull } from '../ui'

function compareVolunteering(a: Volunteering, b: Volunteering) {
  if (a.end_date === null && b.end_date !== null) return -1
  if (a.end_date !== null && b.end_date === null) return 1

  const endDateComparison = compareOptionalDatesDescending(a.end_date, b.end_date)
  if (endDateComparison !== 0) return endDateComparison

  return compareOptionalDatesDescending(a.start_date, b.start_date)
}

export function VolunteeringSection({
  profileId,
  items,
  onChange,
  onSave,
  onDelete,
}: {
  profileId: number
  items: Volunteering[]
  onChange: (v: Volunteering[]) => void
  onSave: (volunteering: Volunteering) => Promise<Volunteering>
  onDelete: (volunteeringId: number) => Promise<void>
}) {
  const currentRoleById = useRef(new Map<number, boolean>())
  const sortedItems = [...items].sort(compareVolunteering)

  const updateItems = (nextItems: Volunteering[]) => {
    onChange([...nextItems].sort(compareVolunteering))
  }

  return (
    <SectionCard
      id="volunteering"
      icon={HandHeart}
      title="Volunteering"
      description="Volunteer roles you have held, such as non-profit work, community service, or other unpaid contributions."
    >
      <EntryList
        sectionKey="volunteering"
        items={sortedItems}
        onChange={updateItems}
        onSaveEntry={(experience) =>
          onSave({
            ...experience,
            end_date: currentRoleById.current.get(experience.id) ? null : experience.end_date,
          })
        }
        onDeleteEntry={(experience) => onDelete(experience.id)}
        noun="volunteering experience"
        createEmpty={() => ({
          id: newTempId(),
          profile_id: profileId,
          title: '',
          organization: '',
          location: null,
          start_date: null,
          end_date: null,
          description: null,
        })}
        validate={(v) => {
          if (!v.title.trim() || !v.organization.trim()) return 'Please add a role title and organization.'
          if (!v.start_date) return 'Please add a start date.'
          const endDate = currentRoleById.current.get(v.id) ? null : v.end_date
          if (v.start_date && endDate && endDate < v.start_date) return 'The end date cannot be before the start date.'
          return null
        }}
        renderSummary={(experience) => <VolunteeringSummary item={experience} />}
        renderForm={(draft, update) => (
          <VolunteeringForm
            draft={draft}
            update={update}
            onCurrentRoleChange={(isCurrent) => currentRoleById.current.set(draft.id, isCurrent)}
          />
        )}
      />
    </SectionCard>
  )
}

function VolunteeringSummary({ item: experience }: { item: Volunteering }) {
  const ongoing = !experience.end_date
  return (
    <div className="flex gap-3">
      <div
        className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-semibold text-primary-foreground"
        aria-hidden="true"
      >
        {experience.organization.slice(0, 2).toUpperCase()}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="font-medium text-foreground">{experience.title}</p>
          {ongoing && (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">
              Current
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          {[experience.organization, experience.location].filter(Boolean).join(' · ')}
        </p>
        <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
          {formatRange(experience.start_date, experience.end_date)}
          {experience.start_date && (
            <span className="text-muted-foreground/70">
              {' · '}{formatDuration(experience.start_date, experience.end_date)}
            </span>
          )}
        </p>
        {experience.description && (
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground/75">{experience.description}</p>
        )}
      </div>
    </div>
  )
}

function VolunteeringForm({
  draft,
  update,
  onCurrentRoleChange,
}: {
  draft: Volunteering
  update: (p: Partial<Volunteering>) => void
  onCurrentRoleChange: (isCurrent: boolean) => void
}) {
  const [currentlyVolunteering, setCurrentlyVolunteering] = useState(
    draft.id > 0 ? !draft.end_date : false,
  )
  useEffect(() => {
    onCurrentRoleChange(currentlyVolunteering)
  }, [draft.id, onCurrentRoleChange, currentlyVolunteering])

  const fid = (field: string) => `volunteering-${draft.id}-${field}`
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Role title" htmlFor={fid('title')} required>
        <TextInput id={fid('title')} aria-required="true" value={draft.title} onChange={(e) => update({ title: e.target.value })} />
      </Field>
      <Field label="Organization" htmlFor={fid('organization')} required>
        <TextInput id={fid('organization')} aria-required="true" value={draft.organization} onChange={(e) => update({ organization: e.target.value })} />
      </Field>
      <Field label="Location" htmlFor={fid('location')} className="sm:col-span-2">
        <TextInput
          id={fid('location')}
          value={draft.location ?? ''}
          placeholder="e.g. Berlin, Germany · Remote"
          onChange={(e) => update({ location: orNull(e.target.value) })}
        />
      </Field>
      <Field label="Start date" htmlFor={fid('start_date')} required>
        <MonthYearInput
          id={fid('start_date')}
          ariaLabel="Start date"
          value={draft.start_date}
          required
          onChange={(start_date) => update({ start_date })}
        />
      </Field>
      <Field label="End date" htmlFor={fid('end_date')}>
        <MonthYearInput
          id={fid('end_date')}
          ariaLabel="End date"
          value={currentlyVolunteering ? null : draft.end_date}
          disabled={currentlyVolunteering}
          onChange={(end_date) => update({ end_date })}
        />
      </Field>
      <div className="sm:col-span-2">
        <Checkbox
          label="I am currently volunteering in this role"
          checked={currentlyVolunteering}
          onChange={(isCurrent) => {
            setCurrentlyVolunteering(isCurrent)
            onCurrentRoleChange(isCurrent)
          }}
        />
      </div>
      <Field
        label="Description"
        htmlFor={fid('description')}
        className="sm:col-span-2"
        hint="Responsibilities and meaningful contributions."
      >
        <TextArea
          id={fid('description')}
          autoResize
          rows={6}
          value={draft.description ?? ''}
          onChange={(e) => update({ description: orNull(e.target.value) })}
        />
      </Field>
    </div>
  )
}
