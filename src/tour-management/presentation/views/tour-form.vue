<script setup>

import {useRoute, useRouter} from "vue-router";
import useTourManagementStore from "../../application/tour-management.store.js";
import {computed, onMounted, ref} from "vue";
import {Tour} from "../../domain/model/tour.entity.js";
import {useI18n} from "vue-i18n";

const route = useRoute()
const router = useRouter()
const store = useTourManagementStore()
const {t} = useI18n()
const { errors, addTour, updateTour, getTourById, changeStatus } = store
const saving = ref(false)

const STATUS = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  UNAVAILABLE: 'UNAVAILABLE'
}

const form = ref({
  agencyId: null,
  title: '',
  description: '',
  duration: '',
  difficulty: '',
  priceAmount: 0.0,
  priceCurrency: ''
})

const isEdit = computed(() => !!route.params.id )

/* Tour guardado en el store (reactivo: se actualiza cuando cargan o cambian los tours) */
const existing = computed(() => isEdit.value ? getTourById(route.params.id) : null)

onMounted(async () => {
  if(isEdit.value) {
    if (!store.toursLoaded) await store.fetchTours()
    const tour = getTourById(route.params.id)

    if(tour) {
      form.value.agencyId = tour.agencyId
      form.value.title = tour.title
      form.value.description = tour.description
      form.value.duration = tour.duration
      form.value.difficulty = String(tour.difficultyLevel ?? '').toUpperCase()
      form.value.priceAmount = tour.amount
      form.value.priceCurrency = tour.currency
    } else {
      router.push({name: 'tour-management-tours'})
    }
  }
})

/* ---------- Estado del tour ---------- */
const currentStatus = computed(() => String(existing.value?.status || STATUS.DRAFT).toUpperCase())
const hasCheckpoints = computed(() => (existing.value?.checkpoints?.length ?? 0) > 0)

/* Reglas:
   - DRAFT → PUBLISHED: solo si el tour tiene checkpoints
   - DRAFT → UNAVAILABLE: no permitido
   - PUBLISHED → UNAVAILABLE: permitido */
const canPublish = computed(() => currentStatus.value === STATUS.DRAFT && hasCheckpoints.value)
const canMarkUnavailable = computed(() => currentStatus.value === STATUS.PUBLISHED)

const statusTone = computed(() => ({
  [STATUS.DRAFT]: 'neutral',
  [STATUS.PUBLISHED]: 'ok',
  [STATUS.UNAVAILABLE]: 'warn'
}[currentStatus.value] ?? 'neutral'))

const statusLabel = computed(() => t(`tours.status_${currentStatus.value.toLowerCase()}`))

const statusHint = computed(() => {
  if (currentStatus.value === STATUS.DRAFT) {
    return hasCheckpoints.value
        ? t('tours.unavailable_requires_published')
        : t('tours.publish_requires_checkpoints')
  }
  if (currentStatus.value === STATUS.UNAVAILABLE) return t('tours.status_locked')
  return ''
})

/* ---------- Guardado ---------- */
const isFormValid = () =>
    !((!isEdit.value && !form.value.agencyId) || !form.value.title.trim() ||
        !form.value.description.trim() || !form.value.duration.trim() ||
        !Number.isFinite(Number(form.value.priceAmount)) || Number(form.value.priceAmount) < 0 ||
        !form.value.priceCurrency || !form.value.difficulty)

const buildTour = (status) => new Tour({
  id: isEdit.value ? Number(route.params.id) : null,
  agencyId: form.value.agencyId,
  title: form.value.title.trim(),
  description: form.value.description.trim(),
  duration: form.value.duration.trim(),
  difficultyLevel: form.value.difficulty,
  amount: form.value.priceAmount,
  currency: form.value.priceCurrency.trim().toUpperCase(),
  status
})

const saveTour = async () => {
  if (saving.value || !isFormValid()) return

  const tour = buildTour(isEdit.value ? currentStatus.value : STATUS.DRAFT)

  saving.value = true
  const saved = isEdit.value ? await updateTour(tour) : await addTour(tour)
  saving.value = false
  if (saved) navigateBack()
}

/* Cambia el estado de inmediato (guarda también los cambios del formulario) */
const onChangeStatus = async (target) => {
  const allowed = target === STATUS.PUBLISHED ? canPublish.value
      : target === STATUS.UNAVAILABLE ? canMarkUnavailable.value
          : false
  if (saving.value || !allowed) return

  saving.value = true
  await changeStatus(target, Number(route.params.id))
  saving.value = false
}
const navigateBack = () => {
  router.push({name: 'tour-management-tours'})
}

const difficultyOptions = computed(() => [
  { label: t('tours.difficulty_easy'), value: 'EASY' },
  { label: t('tours.difficulty_medium'), value: 'MODERATE' },
  { label: t('tours.difficulty_hard'), value: 'HARD' }
]);

const currencyOptions = [
  { label: 'USD', value: 'USD' },
  { label: 'PEN', value: 'PEN' },
]

</script>

<template>

  <div class="form-container p-4">

    <button type="button" @click="navigateBack" class="back-link inline-flex align-items-center gap-2 mb-4">
      <i class="pi pi-arrow-left"></i>
      <span>{{ t('common.back') }}</span>
    </button>

    <div class="tour-card-form surface-card">
      <span class="subtitle">{{ t('shell.workspace') }}</span>
      <h1 class="title page-heading">{{ isEdit ? t('tours.edit_title') : t('tours.new_title') }}</h1>
      <p class="description-text page-description">{{ t('tours.form_description') }}</p>


      <form @submit.prevent="saveTour">
        <div class="grid formgrid p-fluid">
          <div v-if="!isEdit" class="field col-12 md:col-6 mb-4">
            <label for="agencyId" class="font-bold block mb-2">{{ t('tours.agency_id') }} *</label>
            <pv-input-number id="agencyId" v-model="form.agencyId" :min="1" required class="custom-input w-full"></pv-input-number>
          </div>

          <div class="field col-12 mb-4" :class="isEdit ? 'md:col-12' : 'md:col-6'">
            <label for="title" class="font-bold block mb-2">{{ t('tours.title') }} *</label>
            <pv-input-text id="title" v-model="form.title" class="custom-input w-full" required></pv-input-text>
          </div>

          <div class="field col-12 mb-4">
            <label for="description" class="font-bold block mb-2">{{ t('tours.description') }} *</label>
            <pv-textarea
                id="description"
                v-model="form.description"
                placeholder="Describe this experience"
                rows="4"
                autoResize
                class="custom-input w-full"
                required
            />
          </div>

          <div class="field col-12 md:col-4 mb-4">
            <label for="duration" class="font-bold block mb-2">{{ t('tours.duration') }} *</label>
            <pv-input-text
                id="duration"
                v-model="form.duration"
                placeholder="4 hours"
                class="custom-input w-full"
                required
            />
          </div>

          <div class="field col-12 md:col-4 mb-4">
            <label for="priceAmount" class="font-bold block mb-2">{{ t('tours.amount') }} *</label>
            <pv-input-number
                id="priceAmount"
                v-model="form.priceAmount"
                placeholder="120"
                :min="0"
                :min-fraction-digits="2"
                :max-fraction-digits="2"
                class="custom-input w-full"
                required
            />
          </div>

          <div class="field col-12 md:col-4 mb-4">
            <label for="priceCurrency" class="font-bold block mb-2">{{ t('tours.currency') }} *</label>
            <pv-select
                id="priceCurrency"
                v-model="form.priceCurrency"
                :options="currencyOptions"
                optionLabel="label"
                optionValue="value"
                placeholder="USD"
                class="custom-input w-full"
                required
            />
          </div>

          <div class="field col-12 md:col-6 mb-5">
            <label for="difficulty" class="font-bold block mb-2">{{ t('tours.difficulty') }} *</label>
            <pv-select
                id="difficulty"
                v-model="form.difficulty"
                :options="difficultyOptions"
                optionLabel="label"
                optionValue="value"
                :placeholder="t('tours.difficulty')"
                class="custom-input w-full"
                required
            />
          </div>

          <!-- Estado del tour (solo en edición) -->
          <div v-if="isEdit" class="col-12 mb-4">
            <div class="status-panel" role="group" :aria-label="t('tours.status')">
              <div class="status-panel__current">
                <span class="status-panel__label">{{ t('tours.status') }}</span>
                <span class="status-chip" :class="`status-chip--${statusTone}`">
                  <i class="status-chip__dot" aria-hidden="true"></i>{{ statusLabel }}
                </span>
              </div>

              <div class="status-panel__actions">
                <pv-button
                    type="button"
                    icon="pi pi-check-circle"
                    :label="t('tours.publish')"
                    size="small"
                    :disabled="!canPublish || saving"
                    @click="onChangeStatus(STATUS.PUBLISHED)"
                />
                <pv-button
                    type="button"
                    icon="pi pi-ban"
                    :label="t('tours.mark_unavailable')"
                    size="small"
                    severity="warn"
                    outlined
                    :disabled="!canMarkUnavailable || saving"
                    @click="onChangeStatus(STATUS.UNAVAILABLE)"
                />
              </div>

              <p v-if="statusHint" class="status-panel__hint">
                <i class="pi pi-info-circle" aria-hidden="true"></i>{{ statusHint }}
              </p>
            </div>
          </div>

          <div class="col-12 mt-2">
            <pv-button
                type="submit"
                :label="isEdit ? t('tours.update') : t('tours.create')"
                :loading="saving"
                :disabled="saving"
                class="submit-button w-full font-bold py-3 border-round-xl"
            />
          </div>

        </div>
      </form>

      <p v-if="errors.length" class="tour-form-error" role="alert">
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

.tour-card-form {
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

.tour-form-error {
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

.status-panel__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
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

.status-chip--warn {
  background: rgb(245 158 11 / 14%);
  color: #8a5300;
}

.status-chip--neutral {
  border: 1px solid var(--tm-border);
  background: transparent;
  color: var(--tm-muted);
}

</style>