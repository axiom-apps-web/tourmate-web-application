import { BaseApi } from "../../shared/infrastructure/base-api.js";

const incidentsApiBaseUrl =  import.meta.env.VITE_TOURMATE_PLATFORM_API_URL;

export class SafetyMonitoringApi extends BaseApi {
    constructor() {
        super(incidentsApiBaseUrl);
    }

    async getSafetyData() {
        try {
            const [locationsResponse, alertsResponse, telemetryResponse, wearablesResponse] = await Promise.all([
                this.http.get('/locations'),
                this.http.get('/alerts'),
                this.http.get('/telemetry'),
                this.http.get('/wearables')
            ]);
            const wearables = wearablesResponse.data.map(wearable => this.#mapWearable(wearable));
            return {
                locations: locationsResponse.data
                    .map(location => this.#mapLocation(location))
                    .filter(location => location !== null),
                alerts: alertsResponse.data.map(alert => this.#mapAlert(alert)),
                telemetry: telemetryResponse.data.map(record => this.#mapTelemetry(record, wearables)),
                wearables
            };
        } catch (error) {
            console.error('Error loading safety monitoring data', error);
            throw error;
        }
    }

    async createLocation(location) {
        const payload = {
            ...location,
            latitude: String(location.latitude),
            longitude: String(location.longitude),
            expectedLatitude: location.expectedLatitude !== undefined ? String(location.expectedLatitude) : '',
            expectedLongitude: location.expectedLongitude !== undefined ? String(location.expectedLongitude) : ''
        };
        const response = await this.http.post('/locations', payload);
        const created = this.#mapLocation(response.data);
        if (!created) throw new Error('API returned an invalid location record');
        return created;
    }

    async updateLocation(location) {
        const { id, ...locationData } = location;
        const existingRes = await this.http.get(`/locations/${id}`);
        const { id: _rowId, ...existing } = existingRes.data;
        const payload = {
            ...existing,
            ...locationData,
            latitude: String(location.latitude),
            longitude: String(location.longitude),
            expectedLatitude: location.expectedLatitude !== undefined ? String(location.expectedLatitude) : '',
            expectedLongitude: location.expectedLongitude !== undefined ? String(location.expectedLongitude) : ''
        };
        const response = await this.http.put(`/locations/${id}`, payload);
        const saved = this.#mapLocation(response.data);
        if (!saved) throw new Error('API returned an invalid location record');
        return saved;
    }

    async createAlert(alert) {
        const response = await this.http.post('/alerts', {
            expeditionId: alert.expeditionId,
            userId: alert.touristId,
            incidentId: alert.incidentId ?? null,
            type: alert.type,
            message: alert.message
        });
        return this.#mapAlert(response.data, alert);
    }

    async getAlerts() {
        const response = await this.http.get('/alerts');
        return response.data.map(alert => this.#mapAlert(alert));
    }

    async updateAlert(alert) {
        const action = alert.status === 'RESOLVED' ? 'resolve' : 'acknowledge';
        const response = await this.http.patch(`/alerts/${alert.id}/${action}`);
        return this.#mapAlert(response.data, alert);
    }

    async createTelemetry(record) {
        const response = await this.http.post('/telemetry', {
            expeditionId: record.expeditionId,
            userId: record.touristId,
            heartRate: record.heartRate,
            bloodOxygen: record.bloodOxygen,
            connectivity: record.connectivity,
            distanceFromRouteMeters: record.distanceFromRouteMeters ?? null,
            recordedAt: record.recordedAt
        });
        return this.#mapTelemetry(response.data, [], record);
    }

    async updateTelemetry(record) {
        return this.createTelemetry(record);
    }

    async createWearable(wearable) {
        const response = await this.http.post('/wearables', {
            expeditionId: wearable.activeExpeditionId,
            userId: wearable.touristId,
            deviceSerial: wearable.deviceId,
            batteryLevel: wearable.batteryLevel,
            status: wearable.connectivity,
            lastSyncedAt: wearable.lastSyncAt
        });
        return this.#mapWearable(response.data, wearable);
    }

    async updateWearable(wearable) {
        return this.createWearable(wearable);
    }

    async deleteWearable(id) {
        return this.http.delete(`/wearables/${id}`);
    }

    #mapAlert(alert, fallback = {}) {
        const criticalTypes = ['HEALTH_CRITICAL'];
        const highTypes = ['ROUTE_DEVIATION', 'COMMUNICATION_LOST'];
        return {
            ...fallback,
            id: alert.id,
            incidentId: alert.incidentId ?? fallback.incidentId,
            expeditionId: alert.expeditionId,
            touristId: alert.userId ?? fallback.touristId,
            type: alert.type,
            severity: criticalTypes.includes(alert.type) ? 'CRITICAL' : highTypes.includes(alert.type) ? 'HIGH' : (fallback.severity ?? 'MEDIUM'),
            message: alert.message,
            status: alert.status,
            ...(alert.acknowledgedAt ? { acknowledgedAt: alert.acknowledgedAt } : {}),
            ...(alert.resolvedAt ? { resolvedAt: alert.resolvedAt } : {})
        };
    }

    #mapTelemetry(record, wearables = [], fallback = {}) {
        const wearable = wearables.find(item =>
            item.deviceId === fallback.wearableId ||
            (Number(item.touristId) === Number(record.userId) &&
                Number(item.activeExpeditionId) === Number(record.expeditionId))
        );
        return {
            ...fallback,
            id: record.id,
            incidentId: record.incidentId ?? fallback.incidentId,
            expeditionId: record.expeditionId,
            touristId: record.userId ?? fallback.touristId,
            wearableId: fallback.wearableId ?? wearable?.deviceId,
            heartRate: record.heartRate,
            bloodOxygen: record.bloodOxygen,
            batteryLevel: fallback.batteryLevel ?? wearable?.batteryLevel,
            connectivity: record.connectivity,
            recordedAt: record.recordedAt
        };
    }

    #mapWearable(wearable, fallback = {}) {
        return {
            ...fallback,
            id: wearable.id,
            activeExpeditionId: wearable.expeditionId ?? fallback.activeExpeditionId,
            touristId: wearable.userId ?? fallback.touristId,
            deviceId: wearable.deviceSerial,
            batteryLevel: wearable.batteryLevel,
            connectivity: wearable.status,
            lastSyncAt: wearable.lastSyncedAt
        };
    }

    #mapLocation(row) {
        if (row.latitude === undefined || row.longitude === undefined || row.expeditionId === undefined || row.touristId === undefined || !row.recordedAt) {
            return null;
        }
        const latitude = this.#parseCoordinate(row.latitude);
        const longitude = this.#parseCoordinate(row.longitude);
        if (latitude === null || longitude === null) return null;
        const expectedLatitude = row.expectedLatitude === undefined || row.expectedLatitude === '' ? undefined : this.#parseCoordinate(row.expectedLatitude);
        const expectedLongitude = row.expectedLongitude === undefined || row.expectedLongitude === '' ? undefined : this.#parseCoordinate(row.expectedLongitude);
        return {
            id: row.id,
            ...(row.incidentId !== undefined ? { incidentId: Number(row.incidentId) } : {}),
            expeditionId: Number(row.expeditionId),
            touristId: Number(row.touristId),
            latitude,
            longitude,
            recordedAt: row.recordedAt,
            ...(expectedLatitude !== undefined ? { expectedLatitude } : {}),
            ...(expectedLongitude !== undefined ? { expectedLongitude } : {})
        };
    }

    #parseCoordinate(value) {
        const coordinate = typeof value === 'string' && value.trim() ? Number(value) : value;
        return typeof coordinate === 'number' && Number.isFinite(coordinate) ? coordinate : null;
    }
}