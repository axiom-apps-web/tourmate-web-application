<script setup>
import {computed, onMounted, ref, toRefs} from "vue";
import {useI18n} from "vue-i18n";
import {Button as PvButton, Menu as PvMenu, useConfirm} from "primevue";
import useTourManagementStore from "../../application/tour-management.store.js";
import {useRouter} from "vue-router";

const store = useTourManagementStore()
const router = useRouter();
const confirm = useConfirm();

const { tourSchedules, tours,  errors, tourSchedulesLoaded } = toRefs(store);
const { fetchTourSchedules, fetchTours } = store

onMounted(() => {
  if(!tourSchedulesLoaded.value) {
    fetchTourSchedules()
    fetchTours()
  }
})

const emit = defineEmits(['edit', 'delete', 'add-participant']);

const {t, locale} = useI18n();


const participantName = (p) => {
  if (typeof p === 'string') return p;
  return p?.fullName
      || p?.name
      || [p?.firstName, p?.lastName].filter(Boolean).join(' ')
      || p?.email
      || `#${p?.id ?? ''}`;
};

const initialsOf = (name) =>
    String(name).trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join('') || '?';

const statusTone = (status) => {
  const s = String(status ?? '').toLowerCase();
  if (/(cancel)/.test(s)) return 'danger';
  if (/(opened)/.test(s)) return 'ok';
  if (/(closed)/.test(s)) return 'warn';
  return 'neutral';
};

const MAX_AVATARS = 4;


const items = computed(() => {
  const dayFmt = new Intl.DateTimeFormat(locale.value, { day: '2-digit' });
  const monthFmt = new Intl.DateTimeFormat(locale.value, { month: 'short' });
  const weekdayFmt = new Intl.DateTimeFormat(locale.value, { weekday: 'short' });
  const timeFmt = new Intl.DateTimeFormat(locale.value, { hour: '2-digit', minute: '2-digit' });

  return tourSchedules.value.map((s) => {
    const tour = tours.value.find((tr) => tr.id === s.tourId)

    const date = new Date(s.departureDateTime);
    const validDate = !Number.isNaN(date.getTime());

    const names = (s.participants ?? []).map(participantName);
    const count = names.length;
    const max = Number(s.maxCapacity) || 0;
    const ratio = max > 0 ? Math.min(count / max, 1) : 0;
    const full = max > 0 && count >= max;

    return {
      schedule: s,
      id: s.id,
      title: tour?.title ?? `${t('schedules.tour')} #${s.tourId ?? '—'}`,
      valid: validDate,
      day: validDate ? dayFmt.format(date) : '--',
      month: validDate ? monthFmt.format(date).replace('.', '') : '',
      weekday: validDate ? weekdayFmt.format(date).replace('.', '') : '',
      time: validDate ? timeFmt.format(date) : s.departureDateTime,
      isPast: validDate && date.getTime() < Date.now(),
      tone: statusTone(s.status),
      names,
      count,
      max,
      percent: Math.round(ratio * 100),
      left: Math.max(max - count, 0),
      full,
      load: full ? 'full' : ratio >= 0.7 ? 'high' : 'ok',
      avatars: names.slice(0, MAX_AVATARS),
      extra: Math.max(count - MAX_AVATARS, 0),
    };
  });
});


const expanded = ref(new Set());
const isExpanded = (id) => expanded.value.has(id);
const toggleExpanded = (id) => {
  const next = new Set(expanded.value);
  next.has(id) ? next.delete(id) : next.add(id);
  expanded.value = next;
};


const menu = ref();
const activeSchedule = ref(null);
const toggleMenu = (event, schedule) => {
  activeSchedule.value = schedule;
  menu.value.toggle(event);
};

const menuItems = computed(() => [
  {
    label: t('tour_schedules.add_participant'),
    icon: 'pi pi-user-plus',
    command: () => emit('add-participant', activeSchedule.value)
  },
  {
    label: t('tour_schedules.edit'),
    icon: 'pi pi-pencil',
    command: () => emit('edit', activeSchedule.value)
  },
  {
    label: t('tour_schedules.delete'),
    icon: 'pi pi-trash',
    class: 'schedule-menu-item-danger',
    command: () => emit('delete', activeSchedule.value)
  }
]);
</script>

<template>
  <section class="schedule-list" :aria-label="t('tour_schedules.title')">
    <ul v-if="items.length" class="schedule-list__items">
      <li v-for="item in items" :key="item.id">
        <article
            class="schedule surface-card"
            :class="{ 'schedule--past': item.isPast, 'schedule--cancelled': item.tone === 'danger' }"
            :aria-labelledby="`schedule-title-${item.id}`"
        >
          <div class="schedule__body">
            <!-- Talón con la fecha -->
            <div class="schedule__stub" :aria-label="`${item.weekday} ${item.day} ${item.month} ${item.time}`">
              <span class="schedule__weekday">{{ item.weekday }}</span>
              <span class="schedule__day">{{ item.day }}</span>
              <span class="schedule__month">{{ item.month }}</span>
            </div>

            
            <div class="schedule__main">
              <div class="schedule__top">
                <div class="schedule__heading">
                  <h3 :id="`schedule-title-${item.id}`">{{ item.title }}</h3>
                  <p class="schedule__time">
                    <i class="pi pi-clock" aria-hidden="true"></i>
                    {{ t('tour_schedules.departure') }} {{ item.time }}
                  </p>
                </div>

                <div class="schedule__top-end">
                  <span class="schedule-status" :class="`schedule-status--${item.tone}`">
                    <i class="schedule-status__dot" aria-hidden="true"></i>{{ item.schedule.status }}
                  </span>
                  <pv-button
                      class="schedule__menu-btn"
                      icon="pi pi-ellipsis-h"
                      text
                      rounded
                      size="small"
                      severity="secondary"
                      :aria-label="`${t('tour_schedules.actions')}: ${item.title}`"
                      aria-haspopup="true"
                      @click="toggleMenu($event, item.schedule)"
                  />
                </div>
              </div>

              
              <div class="schedule__foot">
                <div class="capacity" :class="`capacity--${item.load}`">
                  <div class="capacity__row">
                    <span class="capacity__count">
                      <strong>{{ item.count }}</strong>/{{ item.max }} {{ t('tour_schedules.participants') }}
                    </span>
                    <span class="capacity__hint">
                      {{ item.full ? t('tour_schedules.full') : `${item.left} ${t('tour_schedules.spots_left')}` }}
                    </span>
                  </div>
                  <div
                      class="capacity__track"
                      role="progressbar"
                      :aria-valuenow="item.count"
                      aria-valuemin="0"
                      :aria-valuemax="item.max"
                      :aria-label="t('tour_schedules.capacity')"
                  >
                    <span class="capacity__fill" :style="{ width: `${item.percent}%` }"></span>
                  </div>
                </div>

                <div class="schedule__people">
                  <div v-if="item.count" class="avatars" aria-hidden="true">
                    <span v-for="(name, i) in item.avatars" :key="i" class="avatar" :title="name">
                      {{ initialsOf(name) }}
                    </span>
                    <span v-if="item.extra" class="avatar avatar--more">+{{ item.extra }}</span>
                  </div>
                  <span v-else class="schedule__empty">{{ t('tour_schedules.no_participants') }}</span>

                  <pv-button
                      v-if="item.count"
                      class="schedule__toggle"
                      :icon="isExpanded(item.id) ? 'pi pi-chevron-up' : 'pi pi-chevron-down'"
                      :aria-label="isExpanded(item.id) ? t('tour_schedules.hide_list') : t('tour_schedules.show_list')"
                      :title="isExpanded(item.id) ? t('tour_schedules.hide_list') : t('tour_schedules.show_list')"
                      text
                      rounded
                      size="small"
                      severity="secondary"
                      :aria-expanded="isExpanded(item.id)"
                      :aria-controls="`schedule-people-${item.id}`"
                      @click="toggleExpanded(item.id)"
                  />
                </div>
              </div>
            </div>
          </div>
          
          <div
              :id="`schedule-people-${item.id}`"
              class="roster"
              :class="{ 'roster--open': isExpanded(item.id) }"
              :inert="!isExpanded(item.id)"
          >
            <div class="roster__inner">
              <ol class="roster__list">
                <li v-for="(name, i) in item.names" :key="i" class="roster__item">
                  <span class="avatar avatar--sm" aria-hidden="true">{{ initialsOf(name) }}</span>
                  <span class="roster__name">{{ name }}</span>
                </li>
              </ol>
            </div>
          </div>
        </article>
      </li>
    </ul>

    
    <div v-else class="schedule-empty surface-card">
      <i class="pi pi-calendar" aria-hidden="true"></i>
      <p>{{ t('tour_schedules.empty') }}</p>
    </div>

    <pv-menu ref="menu" :model="menuItems" popup />
  </section>
</template>

<style scoped>

.schedule-list {
  width: 100%;
  max-width: 60rem;
  margin-inline: auto;
  padding: 1.5rem 1rem 2rem;
}

.schedule-list__items {
  display: grid;
  gap: 1.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}


.schedule {
  position: relative;
  overflow: hidden;
  padding: 0;
  transition: border-color 160ms ease, box-shadow 160ms ease;
}

.schedule:hover,
.schedule:focus-within {
  border-color: var(--tm-green-700);
  box-shadow: 0 0.15rem 0.3rem rgb(19 53 31 / 8%), 0 0.7rem 1.4rem rgb(19 53 31 / 12%);
}

.schedule--past {
  opacity: 0.78;
}

.schedule--cancelled .schedule__main h3 {
  text-decoration: line-through;
  text-decoration-thickness: 1px;
}

.schedule__body {
  display: flex;
  min-width: 0;
}


.schedule__stub {
  position: relative;
  display: flex;
  flex: 0 0 4.25rem;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0;
  padding: 0.6rem 0.4rem;
  background:
      radial-gradient(120% 80% at 0% 0%, rgb(255 255 255 / 18%), transparent 60%),
      linear-gradient(160deg, var(--tm-green-700), var(--tm-green-900));
  color: #fff;
  text-align: center;
}


.schedule__stub::before {
  position: absolute;
  top: 0.7rem;
  right: -1px;
  bottom: 0.7rem;
  width: 0;
  border-right: 2px dashed rgb(255 255 255 / 45%);
  content: "";
}


.schedule__stub::after {
  position: absolute;
  top: -0.5rem;
  right: -0.5rem;
  width: 1rem;
  height: 1rem;
  border: 1px solid var(--tm-border);
  border-radius: 50%;
  background: var(--tm-bg, #f4f7f4);
  content: "";
}

.schedule__weekday,
.schedule__month {
  font-size: 0.72rem;
  font-weight: 600;
  line-height: 1.3;
  opacity: 0.85;
}

.schedule__day {
  font-size: 1.5rem;
  font-weight: 750;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}


.schedule__main {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 0.6rem;
  padding: 0.7rem 0.9rem 0.7rem 1rem;
}

.schedule__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
}

.schedule__heading {
  min-width: 0;
}

.schedule__heading h3 {
  margin: 0;
  color: var(--tm-text);
  font-size: 1rem;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.schedule__time {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  margin: 0.15rem 0 0;
  color: var(--tm-muted);
  font-size: 0.78rem;
}

.schedule__top-end {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.15rem;
}

.schedule__menu-btn {
  width: 1.9rem;
  height: 1.9rem;
}


.schedule-status {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  background: var(--tm-green-100);
  color: var(--tm-green-900);
  font-size: 0.72rem;
  font-weight: 650;
}

.schedule-status__dot {
  width: 0.42rem;
  height: 0.42rem;
  border-radius: 50%;
  background: currentColor;
}

.schedule-status--ok .schedule-status__dot {
  box-shadow: 0 0 0 0.16rem rgb(34 139 74 / 22%);
}

.schedule-status--warn {
  background: rgb(245 158 11 / 14%);
  color: #8a5300;
}

.schedule-status--danger {
  background: rgb(220 38 38 / 10%);
  color: var(--tm-danger, #b42318);
}

.schedule-status--neutral {
  border: 1px solid var(--tm-border);
  background: transparent;
  color: var(--tm-muted);
}


.schedule__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1.25rem;
  padding-top: 0.55rem;
  border-top: 1px dashed var(--tm-border);
}

.capacity {
  --capacity-color: var(--tm-green-700);
  display: grid;
  flex: 1 1 11rem;
  gap: 0.3rem;
  min-width: 0;
}

.capacity--high { --capacity-color: #d98a00; }
.capacity--full { --capacity-color: var(--tm-danger, #b42318); }

.capacity__row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.76rem;
}

.capacity__count {
  color: var(--tm-muted);
}

.capacity__count strong {
  color: var(--tm-text);
  font-size: 0.85rem;
}

.capacity__hint {
  color: var(--capacity-color);
  font-weight: 650;
}

.capacity__track {
  height: 0.35rem;
  overflow: hidden;
  border-radius: 999px;
  background: var(--tm-green-100);
}

.capacity__fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--capacity-color);
  transition: width 400ms ease;
}


.schedule__people {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.25rem;
}

.schedule__empty {
  color: var(--tm-muted);
  font-size: 0.78rem;
}

.schedule__toggle {
  width: 1.9rem;
  height: 1.9rem;
}

.avatars {
  display: flex;
  align-items: center;
}

.avatar {
  display: inline-grid;
  width: 1.65rem;
  height: 1.65rem;
  place-items: center;
  border: 2px solid var(--tm-surface, #fff);
  border-radius: 50%;
  background: var(--tm-green-100);
  color: var(--tm-green-900);
  font-size: 0.62rem;
  font-weight: 700;
}

.avatars .avatar + .avatar {
  margin-left: -0.45rem;
}

.avatar--more {
  background: var(--tm-green-900);
  color: #fff;
}

.avatar--sm {
  width: 1.5rem;
  height: 1.5rem;
  flex-shrink: 0;
  border-width: 0;
  font-size: 0.6rem;
}

.roster {
  display: grid;
  grid-template-rows: 0fr;
  border-top: 0 solid var(--tm-border);
  background: linear-gradient(180deg, var(--tm-green-100), transparent 320%);
  transition: grid-template-rows 260ms ease, border-width 260ms ease;
}

.roster--open {
  grid-template-rows: 1fr;
  border-top-width: 1px;
}

.roster__inner {
  min-height: 0;
  overflow: hidden;
}

.roster__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
  gap: 0.4rem 1rem;
  margin: 0;
  padding: 0.75rem 1rem 0.75rem 5.25rem;
  list-style: none;
}

.roster__item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.roster__name {
  overflow: hidden;
  color: var(--tm-text);
  font-size: 0.84rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.schedule-empty {
  display: grid;
  justify-items: center;
  gap: 0.5rem;
  padding: 2.5rem 1rem;
  color: var(--tm-muted);
  text-align: center;
}

.schedule-empty i {
  font-size: 1.6rem;
}

.schedule-empty p {
  margin: 0;
}


:deep(.schedule-menu-item-danger .p-menu-item-content),
:deep(.schedule-menu-item-danger .p-menu-item-icon) {
  color: var(--tm-danger);
}

@media (max-width: 520px) {
  .schedule-list {
    padding-inline: 0.75rem;
  }

  .schedule__stub {
    flex-basis: 3.75rem;
  }

  .schedule__top {
    flex-direction: column;
  }

  .schedule__top-end {
    align-self: stretch;
    justify-content: space-between;
  }

  .roster__list {
    padding-left: 1rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .schedule,
  .roster,
  .capacity__fill {
    transition: none;
  }
}
</style>