<script setup>
import {computed, onBeforeUnmount, onMounted, ref, toRefs} from "vue";
import {useI18n} from "vue-i18n";
import {Button as PvButton, Menu as PvMenu, useConfirm} from "primevue";
import useTourManagementStore from "../../application/tour-management.store.js";
import {useRoute, useRouter} from "vue-router";

const store = useTourManagementStore();
const route = useRoute();
const router = useRouter();
const confirm = useConfirm();

const { tours } = toRefs(store);
const { fetchTours, getTourById } = store;

onMounted(() => {
  if (!tours.value.length) fetchTours();
});

const tourId = computed(() => Number(route.params.id));
const tour = computed(() => getTourById(tourId.value));
const tourTitle = computed(() => tour.value?.title ?? '');
const checkpoints = computed(() => tour.value?.checkpoints ?? []);

const emit = defineEmits(['add', 'delete']);

const {t} = useI18n();

/* ---------- Helpers ---------- */
const formatCoord = (n) => {
  const num = Number(n);
  return Number.isFinite(num) ? num.toFixed(5).replace(/\.?0+$/, '') : String(n);
};

/* ---------- View-model ---------- */
const items = computed(() => {
  const sorted = [...checkpoints.value].sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.id ?? 0) - (b.id ?? 0)
  );
  const last = sorted.length - 1;

  return sorted.map((cp, index) => {
    const hasCoords = cp.xaxis !== null && cp.xaxis !== undefined
        && cp.yaxis !== null && cp.yaxis !== undefined;
    return {
      checkpoint: cp,
      id: cp.id ?? `idx-${index}`,
      position: index + 1,
      name: cp.name,
      isFirst: index === 0,
      isLast: index === last && last > 0,
      hasCoords,
      x: hasCoords ? formatCoord(cp.xaxis) : '',
      y: hasCoords ? formatCoord(cp.yaxis) : '',
    };
  });
});

/* ---------- Copiar coordenadas ---------- */
const copiedId = ref(null);
let copyTimer = null;

const copyCoords = async (item) => {
  try {
    await navigator.clipboard.writeText(`${item.x}, ${item.y}`);
    copiedId.value = item.id;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (copiedId.value = null), 1500);
  } catch {
    /* el portapapeles puede no estar disponible (http, permisos) */
  }
};

onBeforeUnmount(() => clearTimeout(copyTimer));

/* ---------- Acciones (ajusta a tu router y store) ---------- */
const onAdd = () => {
  router.push({ name: 'tour-management-checkpoints-new', params: { id: tourId.value } });
};



const onDelete = (checkpoint) => {
  confirm.require({
    message: t('checkpoints.delete_confirm'),
    accept: () => {
      // store.deleteCheckpoint(tourId.value, checkpoint.id);
    }
  });
};

/* ---------- Menú compartido ---------- */
const menu = ref();
const activeCheckpoint = ref(null);
const toggleMenu = (event, checkpoint) => {
  activeCheckpoint.value = checkpoint;
  menu.value.toggle(event);
};

const menuItems = computed(() => [
  {
    label: t('checkpoints.delete'),
    icon: 'pi pi-trash',
    class: 'checkpoint-menu-item-danger',
    command: () => onDelete(activeCheckpoint.value)
  }
]);
</script>

<template>
  <section class="checkpoints surface-card" :aria-label="t('checkpoints.title')">
    <!-- Cabecera -->
    <header class="checkpoints__header">
      <div class="checkpoints__heading">
        <span class="checkpoints__icon" aria-hidden="true"><i class="pi pi-map"></i></span>
        <div>
          <h2>{{ t('checkpoints.title') }}</h2>
          <p v-if="tourTitle" class="checkpoints__subtitle">{{ tourTitle }}</p>
        </div>
        <span class="checkpoints__count" :aria-label="`${items.length} ${t('checkpoints.title')}`">
          {{ items.length }}
        </span>
      </div>

      <pv-button
          icon="pi pi-plus"
          :label="t('checkpoints.add')"
          size="small"
          @click="onAdd"
      />
    </header>

    <!-- Línea de tiempo -->
    <ol v-if="items.length" class="route">
      <li
          v-for="item in items"
          :key="item.id"
          class="route__step"
          :class="{ 'route__step--first': item.isFirst, 'route__step--last': item.isLast }"
      >
        <!-- Nodo -->
        <span
            class="route__node"
            :class="{ 'route__node--start': item.isFirst, 'route__node--end': item.isLast }"
            aria-hidden="true"
        >
          <i v-if="item.isLast" class="pi pi-flag-fill"></i>
          <template v-else>{{ item.position }}</template>
        </span>

        <!-- Tarjeta -->
        <div class="stop">
          <div class="stop__info">
            <div class="stop__title-row">
              <h3 class="stop__name">
                <span class="sr-only">{{ item.position }}. </span>{{ item.name }}
              </h3>
              <span v-if="item.isFirst && items.length > 1" class="stop__tag stop__tag--start">
                {{ t('checkpoints.start') }}
              </span>
              <span v-else-if="item.isLast" class="stop__tag stop__tag--end">
                {{ t('checkpoints.end') }}
              </span>
            </div>

            <div v-if="item.hasCoords" class="stop__coords">
              <i class="pi pi-map-marker" aria-hidden="true"></i>
              <span><abbr title="X">X</abbr> {{ item.x }}</span>
              <span class="stop__sep" aria-hidden="true">·</span>
              <span><abbr title="Y">Y</abbr> {{ item.y }}</span>
              <button
                  type="button"
                  class="stop__copy"
                  :class="{ 'is-copied': copiedId === item.id }"
                  :aria-label="`${t('checkpoints.copy')}: ${item.name}`"
                  :title="copiedId === item.id ? t('checkpoints.copied') : t('checkpoints.copy')"
                  @click="copyCoords(item)"
              >
                <i :class="copiedId === item.id ? 'pi pi-check' : 'pi pi-copy'" aria-hidden="true"></i>
              </button>
            </div>
            <p v-else class="stop__coords stop__coords--empty">
              <i class="pi pi-map-marker" aria-hidden="true"></i>{{ t('checkpoints.no_coordinates') }}
            </p>
          </div>

          <pv-button
              class="stop__menu-btn"
              icon="pi pi-ellipsis-h"
              text
              rounded
              size="small"
              severity="secondary"
              :aria-label="`${t('checkpoints.actions')}: ${item.name}`"
              aria-haspopup="true"
              @click="toggleMenu($event, item.checkpoint)"
          />
        </div>
      </li>
    </ol>

    <!-- Estado vacío -->
    <div v-else class="checkpoints__empty">
      <span class="checkpoints__empty-icon" aria-hidden="true"><i class="pi pi-map-marker"></i></span>
      <p>{{ t('checkpoints.empty') }}</p>
      <pv-button
          icon="pi pi-plus"
          :label="t('checkpoints.add')"
          size="small"
          outlined
          @click="emit('add')"
      />
    </div>

    <pv-menu ref="menu" :model="menuItems" popup />
  </section>
</template>

<style scoped>
.checkpoints {
  padding: 0;
  overflow: hidden;
}

/* ---------- Cabecera ---------- */
.checkpoints__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid var(--tm-border);
  background: linear-gradient(180deg, var(--tm-green-100), transparent 280%);
}

.checkpoints__heading {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}

.checkpoints__heading h2 {
  margin: 0;
  color: var(--tm-text);
  font-size: 1.05rem;
  line-height: 1.3;
}

.checkpoints__subtitle {
  margin: 0.1rem 0 0;
  overflow: hidden;
  color: var(--tm-muted);
  font-size: 0.8rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.checkpoints__icon {
  display: grid;
  width: 2.25rem;
  height: 2.25rem;
  flex-shrink: 0;
  place-items: center;
  border-radius: 0.7rem;
  background: linear-gradient(160deg, var(--tm-green-700), var(--tm-green-900));
  color: #fff;
}

.checkpoints__count {
  display: inline-grid;
  min-width: 1.6rem;
  height: 1.6rem;
  place-items: center;
  padding-inline: 0.4rem;
  border-radius: 999px;
  background: var(--tm-green-100);
  color: var(--tm-green-900);
  font-size: 0.78rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

/* ---------- Línea de tiempo ---------- */
.route {
  margin: 0;
  padding: 1rem 1.25rem 1.25rem;
  list-style: none;
}

.route__step {
  position: relative;
  display: grid;
  grid-template-columns: 1.75rem 1fr;
  align-items: start;
  gap: 0.65rem;
  padding-bottom: 0.55rem;
}

.route__step:last-child {
  padding-bottom: 0;
}

/* Línea que conecta los nodos */
.route__step::before {
  position: absolute;
  top: 1.05rem;
  bottom: -1.05rem;
  left: calc(0.875rem - 1px);
  width: 0;
  border-left: 2px dashed var(--tm-border);
  content: "";
}

.route__step:last-child::before {
  display: none;
}

.route__node {
  position: relative;
  z-index: 1;
  display: grid;
  width: 1.75rem;
  height: 1.75rem;
  margin-top: 0.175rem;
  place-items: center;
  border: 2px solid var(--tm-green-700);
  border-radius: 50%;
  background: var(--tm-surface, #fff);
  color: var(--tm-green-900);
  font-size: 0.75rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.route__node--start {
  background: var(--tm-green-700);
  box-shadow: 0 0 0 0.2rem rgb(34 139 74 / 18%);
  color: #fff;
}

.route__node--end {
  border-color: var(--tm-green-900);
  background: var(--tm-green-900);
  color: #fff;
  font-size: 0.7rem;
}

/* ---------- Parada (compacta) ---------- */
.stop {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  min-width: 0;
  min-height: 2.1rem;
  padding: 0.25rem 0.35rem 0.25rem 0.75rem;
  border: 1px solid var(--tm-border);
  border-radius: 0.6rem;
  background: var(--tm-surface, #fff);
  transition: border-color 160ms ease, box-shadow 160ms ease;
}

.stop:hover,
.stop:focus-within {
  border-color: var(--tm-green-700);
  box-shadow: 0 0.35rem 0.8rem rgb(19 53 31 / 10%);
}

/* Nombre y coordenadas en la misma línea */
.stop__info {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.1rem 0.9rem;
  min-width: 0;
}

.stop__title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  min-width: 0;
}

.stop__name {
  margin: 0;
  color: var(--tm-text);
  font-size: 0.9rem;
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.stop__tag {
  padding: 0.05rem 0.45rem;
  border-radius: 999px;
  font-size: 0.66rem;
  font-weight: 650;
}

.stop__tag--start {
  background: var(--tm-green-100);
  color: var(--tm-green-900);
}

.stop__tag--end {
  background: var(--tm-green-900);
  color: #fff;
}

/* Coordenadas */
.stop__coords {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.3rem;
  margin: 0;
  color: var(--tm-muted);
  font-size: 0.72rem;
  font-variant-numeric: tabular-nums;
}

.stop__coords abbr {
  color: var(--tm-green-700);
  font-weight: 700;
  text-decoration: none;
}

.stop__coords--empty {
  font-style: italic;
}

.stop__sep {
  opacity: 0.6;
}

.stop__copy {
  display: inline-grid;
  width: 1.3rem;
  height: 1.3rem;
  place-items: center;
  margin-left: 0.1rem;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--tm-muted);
  cursor: pointer;
  font-size: 0.68rem;
  transition: background 140ms ease, color 140ms ease;
}

.stop__copy:hover,
.stop__copy:focus-visible {
  background: var(--tm-green-100);
  color: var(--tm-green-900);
}

.stop__copy.is-copied {
  background: var(--tm-green-100);
  color: var(--tm-green-700);
}

.stop__menu-btn {
  flex-shrink: 0;
  width: 1.6rem;
  height: 1.6rem;
  padding: 0;
}

.stop__menu-btn :deep(.p-button-icon) {
  font-size: 0.8rem;
}

/* ---------- Vacío ---------- */
.checkpoints__empty {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
  padding: 2.5rem 1rem;
  color: var(--tm-muted);
  text-align: center;
}

.checkpoints__empty p {
  margin: 0;
}

.checkpoints__empty-icon {
  display: grid;
  width: 3rem;
  height: 3rem;
  place-items: center;
  border: 2px dashed var(--tm-border);
  border-radius: 50%;
  font-size: 1.2rem;
}

/* ---------- Utilidades ---------- */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

/* ---------- Menú ---------- */
:deep(.checkpoint-menu-item-danger .p-menu-item-content),
:deep(.checkpoint-menu-item-danger .p-menu-item-icon) {
  color: var(--tm-danger);
}

/* ---------- Responsive ---------- */
@media (max-width: 520px) {
  .checkpoints__header {
    padding-inline: 1rem;
  }

  .route {
    padding-inline: 1rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .stop,
  .stop__copy {
    transition: none;
  }
}
</style>