<script setup>

import {useRoute, useRouter} from "vue-router";
import useTourManagementStore from "../../application/tour-management.store.js";
import {computed, ref} from "vue";
import {Checkpoint} from "../../domain/model/checkpoint.entity.js";
import {useI18n} from "vue-i18n";

const route = useRoute()
const router = useRouter()
const store = useTourManagementStore()
const {t} = useI18n()
const { checkpointErrors, addCheckpoint, getTourById } = store
const saving = ref(false)



/* Id del tour al que se agrega el checkpoint (ruta tipo /tours/:id/checkpoints/new) */
const tourId = computed(() => route.params.id)

const tour = computed(() => getTourById(tourId.value))

const checkpointSize = tour.value.checkpoints.length

const form = ref({
  name: '',
  xaxis: null,
  yaxis: null,
  order: checkpointSize + 1,
  description: ''
})

const isValidNumber = (value) => value !== null && value !== '' && Number.isFinite(Number(value))

const saveCheckpoint = async () => {
  if (saving.value || !form.value.name.trim() ||
      !isValidNumber(form.value.xaxis) || !isValidNumber(form.value.yaxis) ||
      !Number.isInteger(form.value.order) || form.value.order < 1 ||
      !form.value.description.trim()) return

  const checkpoint = new Checkpoint({
    id: null,
    name: form.value.name.trim(),
    xaxis: Number(form.value.xaxis),
    yaxis: Number(form.value.yaxis),
    order: form.value.order,
    description: form.value.description.trim()
  })

  saving.value = true
  const saved = await addCheckpoint(checkpoint, tourId.value)
  saving.value = false
  if (saved) navigateBack()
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

    <div class="checkpoint-card-form surface-card">
      <span class="subtitle">{{ t('shell.workspace') }}</span>
      <h1 class="title page-heading">{{ t('checkpoints.new_title') }}</h1>
      <p class="description-text page-description">{{ t('checkpoints.form_description') }}</p>

      <form @submit.prevent="saveCheckpoint">
        <div class="grid formgrid p-fluid">
          <div class="field col-12 md:col-8 mb-4">
            <label for="name" class="font-bold block mb-2">{{ t('checkpoints.name') }} *</label>
            <pv-input-text
                id="name"
                v-model="form.name"
                :placeholder="t('checkpoints.name_placeholder')"
                class="custom-input w-full"
                required
            />
          </div>

          <div class="field col-12 md:col-4 mb-4">
            <label for="order" class="font-bold block mb-2">{{ t('checkpoints.order') }} *</label>
            <pv-input-number
                id="order"
                v-model="form.order"
                :min="1"
                :use-grouping="false"
                show-buttons
                class="custom-input w-full"
                required
            />
          </div>

          <div class="field col-12 md:col-6 mb-4">
            <label for="xaxis" class="font-bold block mb-2">{{ t('checkpoints.x_axis') }} *</label>
            <pv-input-number
                id="xaxis"
                v-model="form.xaxis"
                placeholder="-77.0428"
                :min-fraction-digits="0"
                :max-fraction-digits="6"
                :use-grouping="false"
                class="custom-input w-full"
                required
            />
          </div>

          <div class="field col-12 md:col-6 mb-4">
            <label for="yaxis" class="font-bold block mb-2">{{ t('checkpoints.y_axis') }} *</label>
            <pv-input-number
                id="yaxis"
                v-model="form.yaxis"
                placeholder="-12.0464"
                :min-fraction-digits="0"
                :max-fraction-digits="6"
                :use-grouping="false"
                class="custom-input w-full"
                required
            />
          </div>

          <div class="field col-12 mb-5">
            <label for="description" class="font-bold block mb-2">{{ t('checkpoints.description') }} *</label>
            <pv-textarea
                id="description"
                v-model="form.description"
                :placeholder="t('checkpoints.description_placeholder')"
                rows="4"
                autoResize
                class="custom-input w-full"
                required
            />
          </div>

          <div class="col-12 mt-2">
            <pv-button
                type="submit"
                :label="t('checkpoints.create')"
                :loading="saving"
                :disabled="saving"
                class="submit-button w-full font-bold py-3 border-round-xl"
            />
          </div>

        </div>
      </form>

      <p v-if="checkpointErrors.length" class="checkpoint-form-error" role="alert">
        {{ checkpointErrors.map(error => error.message).join(', ') }}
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

.checkpoint-card-form {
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

.checkpoint-form-error {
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

</style>