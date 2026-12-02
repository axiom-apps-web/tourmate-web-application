import { Review } from "../domain/model/review.entity.js";

/**
 * Converts Tourmate Platform review resources into Review entities and back.
 * A review resource has the shape { id, userId, tourId, rating, createdAt, comments: [{ id, reviewId, content, createdAt }] }.
 *
 * @class ReviewAssembler
 */
export class ReviewAssembler {
    /**
     * @param {Object} resource - Review resource from the API (includes its comments).
     * @returns {Review}
     */
    static toEntityFromResource(resource) {
        const comments = Array.isArray(resource.comments) ? resource.comments : [];
        const comment = comments[0];
        return new Review({
            id: resource.id,
            userId: resource.userId,
            tourId: resource.tourId,
            rating: resource.rating,
            createdAt: resource.createdAt ?? '',
            comment: comment ? comment.content : '',
            commentId: comment ? comment.id : null
        });
    }

    /**
     * @param {import('axios').AxiosResponse} response - Response of GET /reviews.
     * @returns {Array<Review>}
     */
    static toEntitiesFromResponse(response) {
        if (response.status !== 200) {
            console.error(`${response.status}, ${response.statusText}`);
            return [];
        }
        const resources = Array.isArray(response.data) ? response.data : [];
        return resources.map(resource => this.toEntityFromResource(resource));
    }

    /**
     * @param {Review} review
     * @returns {Object} Resource for POST /reviews.
     */
    static toCreateResource(review) {
        const comment = review.comment.trim();
        return {
            userId: review.userId,
            tourId: review.tourId,
            rating: review.rating,
            comment: comment.length > 0 ? comment : null
        };
    }

    /**
     * @param {Review} review
     * @returns {Object} Resource for PUT /reviews/{id}.
     */
    static toRatingResource(review) {
        return { rating: review.rating };
    }

    /**
     * @param {Review} review
     * @returns {Object} Resource for the comments of a review.
     */
    static toCommentResource(review) {
        return { content: review.comment.trim() };
    }
}