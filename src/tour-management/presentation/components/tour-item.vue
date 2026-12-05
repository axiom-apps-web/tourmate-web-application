<script setup>
import {Tour} from "../../domain/model/tour.entity.js";
import {computed, ref} from "vue";
import {useI18n} from "vue-i18n";
import {Button as PvButton, Menu as PvMenu} from "primevue";

const props = defineProps({
  tour: { type: Tour, required: true },
});

const emit = defineEmits(['edit', 'delete', 'view-checkpoints', 'add-checkpoint']);

const {t} = useI18n();
const menu = ref();
const menuOpen = ref(false);
const toggleMenu = (event) => menu.value.toggle(event);

const menuItems = computed(() => [
  {
    label: t('tours.edit'),
    icon: 'pi pi-pencil',
    command: () => emit('edit', props.tour)
  },
  {
    label: t('tours.delete'),
    icon: 'pi pi-trash',
    class: 'tour-menu-item-danger',
    command: () => emit('delete', props.tour)
  }
]);


const difficultyLevel = computed(() => {
  const d = String(props.tour.difficultyLevel ?? '').toLowerCase();
  if (/(hard)/.test(d)) return 3;
  if (/(medium)/.test(d)) return 2;
  return 1;
});

const statusTone = computed(() => {
  const s = String(props.tour.status ?? '').toLowerCase();
  if (/(published)/.test(s)) return 'ok';
  if (/(draft)/.test(s)) return 'warn';
  return 'neutral';
});


const agencyInitial = computed(() => String(props.tour.id ?? '?').trim().charAt(0).toUpperCase());


const coverShift = computed(() => {
  const seed = [...String(props.tour.id ?? '')].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return `${(seed % 6) * 14 - 28}deg`;
});
</script>

<template>
  <article
      class="tour-item surface-card"
      :style="{ '--cover-shift': coverShift }"
      :aria-labelledby="`tour-title-${tour.id}`"
  >
   
    <div class="tour-item__cover" aria-hidden="true">
      <span class="tour-item__ridge tour-item__ridge--back"></span>
      <span class="tour-item__ridge tour-item__ridge--front"></span>
    </div>

   
    <header class="tour-item__header">
      <span class="tour-item__badge">
        <i class="pi pi-clock" aria-hidden="true"></i>{{ tour.duration }}
      </span>
      <pv-button
          class="tour-item__menu-btn"
          icon="pi pi-ellipsis-h"
          text
          rounded
          severity="secondary"
          :aria-label="`${t('tours.actions')}: ${tour.title}`"
          :aria-haspopup="true"
          :aria-expanded="menuOpen"
          @click="toggleMenu"
      />
      <pv-menu ref="menu" :model="menuItems" popup @show="menuOpen = true" @hide="menuOpen = false" />
    </header>

    
    <div class="tour-item__seal" :title="`${t('tours.agency_id')} ${tour.agencyId}`">
      <span aria-hidden="true">{{ agencyInitial }}</span>
    </div>

    
    <div class="tour-item__content">
      <p class="tour-item__agency">{{ t('tours.agency_id') }} {{ tour.agencyId }}</p>
      <h2 :id="`tour-title-${tour.id}`">{{ tour.title }}</h2>
      <p class="tour-item__description">{{ tour.description }}</p>

      <div class="tour-item__meta">
        <div
            class="tour-difficulty"
            role="group"
            :aria-label="`${t('tours.difficulty')}: ${tour.difficultyLevel}`"
        >
          <span class="tour-difficulty__bars" aria-hidden="true">
            <i
                v-for="n in 3"
                :key="n"
                :class="{ 'is-on': n <= difficultyLevel }"
                :style="{ height: `${0.45 + n * 0.25}rem` }"
            ></i>
          </span>
          <span class="tour-difficulty__label">{{ tour.difficultyLevel }}</span>
        </div>

        <span class="tour-status" :class="`tour-status--${statusTone}`">
          <i class="tour-status__dot" aria-hidden="true"></i>
          <span class="sr-only">{{ t('tours.status') }}: </span>{{ tour.status }}
        </span>
      </div>
    </div>

    
    <div class="tour-item__actions" role="group" :aria-label="`${t('tours.checkpoints')}: ${tour.title}`">
      <pv-button
          class="tour-item__action"
          icon="pi pi-list"
          :label="t('tours.checkpoints')"
          size="small"
          outlined
          severity="secondary"
          @click="emit('view-checkpoints', tour)"
      />
      <pv-button
          class="tour-item__action"
          icon="pi pi-plus"
          :label="t('tours.add_checkpoint')"
          size="small"
          @click="emit('add-checkpoint', tour)"
      />
    </div>

    <!-- Capa 5: franja de precio -->
    <footer class="tour-item__footer">
      <span class="tour-item__price-label">{{ t('tours.price') }}</span>
      <p class="tour-item__price">
        <strong>{{ tour.amount }}</strong>
        <span>{{ tour.currency }}</span>
      </p>
    </footer>
  </article>
</template>

<style scoped>
.tour-item {
  position: relative;
  display: flex;
  min-width: 0;
  flex-direction: column;
  overflow: hidden;
  padding: 0;
  isolation: isolate;
  transition: transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease;
}

.tour-item:hover,
.tour-item:focus-within {
  transform: translateY(-3px);
  border-color: var(--tm-green-700);
  box-shadow:
      0 0.15rem 0.3rem rgb(19 53 31 / 8%),
      0 1rem 2rem rgb(19 53 31 / 14%);
}


.tour-item__cover {
  position: relative;
  height: 7.5rem;
  overflow: hidden;
  background:
      radial-gradient(120% 90% at 85% 0%, rgb(255 255 255 / 22%), transparent 55%),
      linear-gradient(150deg, var(--tm-green-700), var(--tm-green-900));
}

.tour-item__cover::before {
  position: absolute;
  inset: -40%;
  content: "";
  background: repeating-radial-gradient(
      circle at 78% 30%,
      transparent 0 0.7rem,
      rgb(255 255 255 / 9%) 0.7rem 0.78rem
  );
  transition: transform 400ms ease;
}

.tour-item:hover .tour-item__cover::before {
  transform: translate(-0.6rem, 0.3rem) scale(1.04);
}

.tour-item__ridge {
  position: absolute;
  right: -5%;
  bottom: 0;
  left: -5%;
  background: var(--tm-green-100);
}

.tour-item__ridge--back {
  height: 3.4rem;
  opacity: 0.22;
  clip-path: polygon(0 70%, 18% 35%, 32% 58%, 52% 12%, 70% 52%, 84% 30%, 100% 62%, 100% 100%, 0 100%);
}

.tour-item__ridge--front {
  height: 2.2rem;
  opacity: 0.4;
  clip-path: polygon(0 62%, 22% 78%, 40% 40%, 60% 70%, 80% 38%, 100% 66%, 100% 100%, 0 100%);
}


.tour-item__header {
  position: absolute;
  inset: 0.85rem 0.85rem auto;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.tour-item__badge {
  display: inline-flex;
  min-height: 1.85rem;
  align-items: center;
  gap: 0.4rem;
  padding: 0.3rem 0.75rem;
  border: 1px solid rgb(255 255 255 / 35%);
  border-radius: 999px;
  background: rgb(255 255 255 / 85%);
  backdrop-filter: blur(6px);
  color: var(--tm-green-900);
  font-size: 0.78rem;
  font-weight: 650;
}

.tour-item__menu-btn {
  background: rgb(255 255 255 / 85%);
  backdrop-filter: blur(6px);
  box-shadow: 0 0.1rem 0.4rem rgb(0 0 0 / 12%);
}


.tour-item__seal {
  position: absolute;
  top: 5.9rem;
  left: 1.25rem;
  z-index: 2;
  display: grid;
  width: 3rem;
  height: 3rem;
  place-items: center;
  border: 3px solid var(--tm-surface, #fff);
  border-radius: 50%;
  background: var(--tm-green-100);
  box-shadow: 0 0.25rem 0.7rem rgb(19 53 31 / 20%);
  color: var(--tm-green-900);
  font-size: 1.1rem;
  font-weight: 750;
}

.tour-item__content {
  flex: 1;
  padding: 2rem 1.25rem 1.1rem;
}

.tour-item__agency {
  margin: 0 0 0.25rem;
  color: var(--tm-muted);
  font-size: 0.78rem;
}

.tour-item__content h2 {
  margin: 0;
  color: var(--tm-text);
  font-size: 1.2rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.tour-item__description {
  display: -webkit-box;
  min-height: 3.2rem;
  margin: 0.6rem 0 1.1rem;
  overflow: hidden;
  color: var(--tm-muted);
  line-height: 1.6;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.tour-item__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-top: 0.9rem;
  border-top: 1px dashed var(--tm-border);
}

.tour-difficulty {
  display: inline-flex;
  align-items: flex-end;
  gap: 0.55rem;
}

.tour-difficulty__bars {
  display: inline-flex;
  align-items: flex-end;
  gap: 0.18rem;
}

.tour-difficulty__bars i {
  width: 0.28rem;
  border-radius: 2px;
  background: var(--tm-border);
}

.tour-difficulty__bars i.is-on {
  background: var(--tm-green-700);
}

.tour-difficulty__label {
  color: var(--tm-text);
  font-size: 0.82rem;
  font-weight: 600;
  line-height: 1;
}

.tour-status {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
  background: var(--tm-green-100);
  color: var(--tm-green-900);
  font-size: 0.78rem;
  font-weight: 650;
}

.tour-status__dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: currentColor;
}

.tour-status--ok .tour-status__dot {
  box-shadow: 0 0 0 0.2rem rgb(34 139 74 / 22%);
}

.tour-status--warn {
  background: rgb(245 158 11 / 14%);
  color: #8a5300;
}

.tour-status--neutral {
  background: transparent;
  border: 1px solid var(--tm-border);
  color: var(--tm-muted);
}


.tour-item__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0 1.25rem 1.1rem;
}

.tour-item__action {
  flex: 1 1 8rem;
  min-width: 0;
  justify-content: center;
}


.tour-item__footer {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.9rem 1.25rem;
  border-top: 1px solid var(--tm-border);
  background: linear-gradient(180deg, var(--tm-green-100), transparent 220%);
}

.tour-item__price-label {
  color: var(--tm-muted);
  font-size: 0.82rem;
}

.tour-item__price {
  display: flex;
  align-items: baseline;
  gap: 0.35rem;
  margin: 0;
}

.tour-item__price strong {
  color: var(--tm-text);
  font-size: 1.45rem;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.tour-item__price span {
  color: var(--tm-muted);
  font-size: 0.82rem;
  font-weight: 600;
}


.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.tour-menu-item-danger {
  color: var(--tm-danger);
}


:deep(.tour-menu-item-danger .p-menu-item-content),
:deep(.tour-menu-item-danger .p-menu-item-icon) {
  color: var(--tm-danger);
}

@media (prefers-reduced-motion: reduce) {
  .tour-item,
  .tour-item__cover::before {
    transition: none;
  }

  .tour-item:hover,
  .tour-item:focus-within {
    transform: none;
  }

  .tour-item:hover .tour-item__cover::before {
    transform: none;
  }
}
</style>