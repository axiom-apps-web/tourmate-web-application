import { BaseApi } from "../../shared/infrastructure/base-api.js";
import { BaseEndpoint } from "../../shared/infrastructure/base-endpoint.js";

const platformApiBaseUrl = import.meta.env.VITE_TOURMATE_PLATFORM_API_URL;

const reviewsEndpointPath  = import.meta.env.VITE_REVIEWS_ENDPOINT_PATH  || '/reviews';
const toursEndpointPath    = import.meta.env.VITE_TOURS_ENDPOINT_PATH    || '/tours';
const profilesEndpointPath = import.meta.env.VITE_PROFILES_ENDPOINT_PATH || '/profiles';

/**
 * API client of the Feedback and Tour Reviews bounded context.
 * It uses the Tourmate Platform endpoints: comments are a sub-resource of each review
 * (/reviews/{reviewId}/comments) and reviewer names come from /profiles.
 *
 * @class FeedbackApi
 * @extends BaseApi
 */
export class FeedbackApi extends BaseApi {
    #reviewsEndpoint;
    #toursEndpoint;
    #profilesEndpoint;

    constructor() {
        super(platformApiBaseUrl);
        this.#reviewsEndpoint  = new BaseEndpoint(this, reviewsEndpointPath);
        this.#toursEndpoint    = new BaseEndpoint(this, toursEndpointPath);
        this.#profilesEndpoint = new BaseEndpoint(this, profilesEndpointPath);
    }

    /** GET /reviews (each review includes its comments). */
    getReviews()                     { return this.#reviewsEndpoint.getAll(); }
    /** POST /reviews with { userId, tourId, rating, comment }. */
    createReview(resource)           { return this.#reviewsEndpoint.create(resource); }
    /** PUT /reviews/{id} with { rating }. */
    updateReviewRating(id, resource) { return this.#reviewsEndpoint.update(id, resource); }
    /** DELETE /reviews/{id} (its comments are deleted too). */
    deleteReview(id)                 { return this.#reviewsEndpoint.delete(id); }

    /** POST /reviews/{reviewId}/comments with { content }. */
    addComment(reviewId, resource) {
        return this.http.post(`${reviewsEndpointPath}/${reviewId}/comments`, resource);
    }

    /** PUT /reviews/{reviewId}/comments/{commentId} with { content }. */
    updateComment(reviewId, commentId, resource) {
        return this.http.put(`${reviewsEndpointPath}/${reviewId}/comments/${commentId}`, resource);
    }

    /** DELETE /reviews/{reviewId}/comments/{commentId}. */
    deleteComment(reviewId, commentId) {
        return this.http.delete(`${reviewsEndpointPath}/${reviewId}/comments/${commentId}`);
    }

    /** GET /tours (used only to show the tour title). */
    getTours()    { return this.#toursEndpoint.getAll(); }
    /** GET /profiles (used to show the reviewer full name). */
    getProfiles() { return this.#profilesEndpoint.getAll(); }
}