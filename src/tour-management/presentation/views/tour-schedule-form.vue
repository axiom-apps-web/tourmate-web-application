<script setup>

import {useRoute, useRouter} from "vue-router";
import {storeToRefs} from "pinia";
import useTourManagementStore from "../../application/tour-management.store.js";
import {computed, onMounted, ref} from "vue";
import {TourSchedule} from "../../domain/model/tour-schedule.entity.js";
import {useI18n} from "vue-i18n";
import {DatePicker as PvDatePicker} from "primevue";

const route = useRoute()
const router = useRouter()
const store = useTourManagementStore()
const {t} = useI18n()
const { tours, errors } = storeToRefs(store)
const {
  addTourSchedule,
  updateTourSchedule,
  changeTourScheduleStatus,
  getTourScheduleById,
  getTourById
} = store
const saving = ref(false)

const STATUS = {
  OPENED: 'OPENED',
  CLOSED: 'CLOSED'
}

const form = ref({
  tourId: route.query.tourId ? Number(route.query.tourId) : null,
  departureDateTime: null,   // Date
  maxCapacity: null
})

const isEdit = computed(() => !!route.params.id)

/* Programación guardada en el store (reactiva) */
const existing = computed(() => isEdit.value ? getTourScheduleById(route.params.id) : null)

onMounted(async () => {
  if (!store.toursLoaded) await store.fetchTours()

  if (isEdit.value) {
    if (!store.tourSchedulesLoaded) await store.fetchTourSchedules()
    const schedule = getTourScheduleById(route.params.id)

    if (schedule) {
      form.value.tourId = schedule.tourId
      form.value.departureDateTime = new Date(schedule.departureDateTime)
      form.value.maxCapacity = schedule.maxCapacity
    } else {
      navigateBack()
    }
  }
})

/* ---------- Datos derivados ---------- */
const tourTitle = computed(() => getTourById(existing.value?.tourId)?.title ?? '')
const participantCount = computed(() => existing.value?.participants?.length ?? 0)
const minCapacity = computed(() => Math.max(1, participantCount.value))

/* ---------- Estado ---------- */
const currentStatus = computed(() => String(existing.value?.status || STATUS.OPENED).toUpperCase())
const isOpened = computed(() => currentStatus.value === STATUS.OPENED)
const statusTone = computed(() => isOpened.value ? 'ok' : 'neutral')
const statusLabel = computed(() => t(`schedules.status_${currentStatus.value.toLowerCase()}`))

/* ---------- Guardado ---------- */
const isFormValid = () => {
  const date = form.value.departureDateTime
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return false
  if (!isEdit.value && (!form.value.tourId || date.getTime() <= Date.now())) return false

  const capacity = form.value.maxCapacity
  return Number.isInteger(capacity) && capacity >= minCapacity.value
}

const buildSchedule = () => new TourSchedule({
  id: isEdit.value ? Number(route.params.id) : null,
  tourId: isEdit.value ? existing.value.tourId : form.value.tourId,
  departureDateTime: form.value.departureDateTime.toISOString(),
  maxCapacity: form.value.maxCapacity,
  status: isEdit.value ? currentStatus.value : STATUS.OPENED,
  participants: existing.value?.participants ?? []
})

const saveSchedule = async () => {
  if (saving.value || !isFormValid()) return

  saving.value = true
  const saved = isEdit.value
      ? await updateTourSchedule(buildSchedule())
      : await addTourSchedule(buildSchedule())
  saving.value = false
  if (saved) navigateBack()
}

/* Abre o cierra la programación (OPENED ↔ CLOSED) */
const onToggleStatus = async () => {
  if (saving.value || !isEdit.value) return

  const target = isOpened.value ? STATUS.CLOSED : STATUS.OPENED
  saving.value = true
  await changeTourScheduleStatus(target, Number(route.params.id))
  saving.value = false
}

const navigateBack = () => {
  router.back()
}

</script>

<template>

  <div class="form-container p-4">

    <button type="button" @click="navigateBack" class="back-link inline-flex align-items-center gap-2 mb-4">
      <i class="pi pi-arrow-left"></i>
      <span>{{ t('common.back') }}</span>
    </button>

    <div class="schedule-card-form surface-card">
      <span class="subtitle">{{ t('shell.workspace') }}</span>
      <h1 class="title page-heading">{{ isEdit ? t('schedules.edit_title') : t('schedules.new_title') }}</h1>
      <p class="description-text page-description">{{ t('schedules.form_description') }}</p>

      <p v-if="isEdit && tourTitle" class="schedule-tour">
        <i class="pi pi-map" aria-hidden="true"></i>
        <span>{{ t('schedules.tour') }}:</span>
        <strong>{{ tourTitle }}</strong>
      </p>

      <form @submit.prevent="saveSchedule">
        <div class="grid formgrid p-fluid">

          <!-- Tour (solo al crear) -->
          <div v-if="!isEdit" class="field col-12 mb-4">
            <label for="tourId" class="font-bold block mb-2">{{ t('schedules.tour') }} *</label>
            <pv-select
                id="tourId"
                v-model="form.tourId"
                :options="tours"
                optionLabel="title"
                optionValue="id"
                :placeholder="t('schedules.tour_placeholder')"
                filter
                class="custom-input w-full"
                required
            />
          </div>

          <div class="field col-12 md:col-8 mb-4">
            <label for="departureDateTime" class="font-bold block mb-2">{{ t('schedules.departure') }} *</label>
            <pv-date-picker
                inputId="departureDateTime"
                v-model="form.departureDateTime"
                show-time
                hour-format="24"
                show-icon
                icon-display="input"
                date-format="dd/mm/yy"
                :min-date="isEdit ? null : new Date()"
                :placeholder="t('schedules.departure_placeholder')"
                class="custom-input w-full"
                required
            />
          </div>

          <div class="field col-12 md:col-4 mb-4">
            <label for="maxCapacity" class="font-bold block mb-2">{{ t('schedules.max_capacity') }} *</label>
            <pv-input-number
                id="maxCapacity"
                v-model="form.maxCapacity"
                :min="minCapacity"
                :use-grouping="false"
                show-buttons
                placeholder="12"
                class="custom-input w-full"
                required
            />
            <small v-if="isEdit && participantCount" class="field-hint">
              {{ t('schedules.min_capacity_hint', { n: participantCount }) }}
            </small>
          </div>

          <!-- Estado (solo en edición) -->
          <div v-if="isEdit" class="col-12 mb-4">
            <div class="status-panel" role="group" :aria-label="t('schedules.status')">
              <div class="status-panel__current">
                <span class="status-panel__label">{{ t('schedules.status') }}</span>
                <span class="status-chip" :class="`status-chip--${statusTone}`">
                  <i class="status-chip__dot" aria-hidden="true"></i>{{ statusLabel }}
                </span>
              </div>

              <pv-button
                  type="button"
                  :icon="isOpened ? 'pi pi-lock' : 'pi pi-lock-open'"
                  :label="isOpened ? t('schedules.close') : t('schedules.reopen')"
                  size="small"
                  :severity="isOpened ? 'warn' : 'success'"
                  outlined
                  :disabled="saving"
                  @click="onToggleStatus"
              />

              <p class="status-panel__hint">
                <i class="pi pi-info-circle" aria-hidden="true"></i>
                {{ isOpened ? t('schedules.close_hint') : t('schedules.reopen_hint') }}
              </p>
            </div>
          </div>

          <div class="col-12 mt-2">
            <pv-button
                type="submit"
                :label="isEdit ? t('schedules.update') : t('schedules.create')"
                :loading="saving"
                :disabled="saving"
                class="submit-button w-full font-bold py-3 border-round-xl"
            />
          </div>

        </div>
      </form>

      <p v-if="errors.length" class="schedule-form-error" role="alert">
        {{ errors.map(error => error.message).join(', ') }}
      </p>
    </div>

  </div>

</template>

<style scoped>

.form-container {
  width: min(100% - 2rem, 56.25rem);
  max-width: 900px;
  margin: 0 auto;
  padding-block: clamp(1.5rem, 4vw, 3rem);
}

.back-link {
  min-height: 2.75rem;
  padding: 0.5rem 0;
  border: 0;
  background: transparent;
  color: var(--tm-green-900);
  font-weight: 600;
  cursor: pointer;
}

.schedule-card-form {
  padding: clamp(1.25rem, 4vw, 2.5rem);
}

.subtitle {
  color: var(--tm-green-800);
  font-size: 0.75rem;
  font-weight: 750;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.title {
  margin-top: 0.55rem;
}

.description-text {
  margin-bottom: 1.5rem;
}

.schedule-tour {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin: 0 0 1.5rem;
  padding: 0.6rem 0.85rem;
  border: 1px solid var(--tm-border);
  border-radius: 0.75rem;
  background: var(--tm-green-100);
  color: var(--tm-green-900);
  font-size: 0.9rem;
}

.field-hint {
  display: block;
  margin-top: 0.35rem;
  color: var(--tm-muted);
}

.schedule-form-error {
  color: var(--tm-danger);
  overflow-wrap: anywhere;
}

label {
  color: var(--tm-text);
  font-size: 0.95rem;
}

:deep(.p-inputtext),
:deep(.p-select),
:deep(.p-textarea) {
  min-height: 2.75rem;
  background-color: var(--tm-surface);
  color: var(--tm-text);
  border-radius: 0.75rem !important;
  border-color: var(--tm-border) !important;
}

/* ---------- Panel de estado ---------- */
.status-panel {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  padding: 0.9rem 1rem;
  border: 1px solid var(--tm-border);
  border-radius: 0.75rem;
  background: linear-gradient(180deg, var(--tm-green-100), transparent 280%);
}

.status-panel__current {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.status-panel__label {
  color: var(--tm-muted);
  font-size: 0.85rem;
  font-weight: 600;
}

.status-panel__hint {
  display: flex;
  flex-basis: 100%;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
  color: var(--tm-muted);
  font-size: 0.8rem;
}

.status-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.2rem 0.65rem;
  border-radius: 999px;
  background: var(--tm-green-100);
  color: var(--tm-green-900);
  font-size: 0.78rem;
  font-weight: 650;
}

.status-chip__dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: currentColor;
}

.status-chip--ok .status-chip__dot {
  box-shadow: 0 0 0 0.2rem rgb(34 139 74 / 22%);
}

.status-chip--neutral {
  border: 1px solid var(--tm-border);
  background: transparent;
  color: var(--tm-muted);
}

</style>