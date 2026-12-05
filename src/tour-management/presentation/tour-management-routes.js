const tourList = () => import('./views/tour-list.vue')
const tourScheduleList = () => import('./views/tour-schedule-list.vue')
const checkpointList = () => import('./views/checkpoint-list.vue')
const tourForm = () => import('./views/tour-form.vue')
const tourScheduleForm = () => import('./views/tour-schedule-form.vue')
const checkpointForm = () => import('./views/checkpoint-form.vue')


const tourManagementRoutes = [
    { path: 'tours', name: 'tour-management-tours', component: tourList, meta: { title: 'tours' } },
    { path: 'tours/new', name: 'tour-management-tours-new', component: tourForm, meta: { title: 'new tour' } },
    { path: 'tours/:id/edit', name: 'tour-management-tours-edit', component: tourForm, meta: { title: 'edit tour' } },
    { path: 'tours/:id/checkpoints', name: 'tour-management-checkpoints', component: checkpointList, meta: { title: 'checkpoints' } },
    { path: 'tours/:id/checkpoints/new', name: 'tour-management-checkpoints-new', component: checkpointForm, meta: { title: 'new checkpoint' } },
    { path: 'tour-schedules', name: 'tour-management-tour-schedules', component: tourScheduleList, meta: { title: 'tour schedules' } },
    { path: 'tour-schedules/new', name: 'tour-management-tour-schedules-new', component: tourScheduleForm, meta: { title: 'new tour' } },
    { path: 'tour-schedules/:id/edit', name: 'tour-management-tour-schedules-edit', component: tourScheduleForm, meta: { title: 'edit tour schedule' } },
    { path: '', redirect: 'tours' },
]

export default tourManagementRoutes