import { defineStore } from "pinia";
import { ref } from "vue";
import { FeedbackApi } from "../infrastructure/feedback-api.js";
import { ReviewAssembler } from "../infrastructure/review.assembler.js";

const feedbackApi = new FeedbackApi();

/**
 * Gets the message that the platform sends when a request fails (ProblemDetails).
 * @param {any} error - Axios error.
 * @returns {string}
 */
function toErrorMessage(error) {
    const data = error?.response?.data;
    return data?.detail || data?.title || error?.message || '';
}

/**
 * Application store of the Feedback and Tour Reviews bounded context.
 */
const useFeedbackStore = defineStore('feedback', () => {
    const reviews = ref([]);
    const tours = ref([]);
    const profiles = ref([]);
    const errors = ref([]);
    const actionError = ref('');
    const loaded = ref(false);

    /** Loads the reviews (with their comments) plus the tours and profiles used to show names. */
    async function fetchReviews() {
        const [reviewsResult, toursResult, profilesResult] = await Promise.allSettled([
            feedbackApi.getReviews(),
            feedbackApi.getTours(),
            feedbackApi.getProfiles()
        ]);

        if (reviewsResult.status === 'fulfilled') {
            reviews.value = ReviewAssembler.toEntitiesFromResponse(reviewsResult.value);
        } else {
            errors.value.push(reviewsResult.reason);
        }
        // Tours and profiles are optional: if they fail, the reviews are still shown.
        tours.value = toursResult.status === 'fulfilled' && Array.isArray(toursResult.value.data)
            ? toursResult.value.data : [];
        profiles.value = profilesResult.status === 'fulfilled' && Array.isArray(profilesResult.value.data)
            ? profilesResult.value.data : [];
        loaded.value = true;
    }

    function getReviewById(id) {
        return reviews.value.find(review => String(review.id) === String(id));
    }

    function getTourTitle(tourId) {
        const tour = tours.value.find(item => String(item.id) === String(tourId));
        return tour ? tour.title : null;
    }

    /** Finds the profile of a user (the review keeps the userId of the IAM user). */
    function getProfileByUserId(userId) {
        return profiles.value.find(profile => String(profile.userId) === String(userId));
    }

    function getUserName(userId) {
        const profile = getProfileByUserId(userId);
        if (!profile) return null;
        const fullName = profile.fullName?.trim() || [profile.firstName, profile.lastName].filter(Boolean).join(' ');
        return fullName || null;
    }

    function clearActionError() {
        actionError.value = '';
    }

    /** Creates the review together with its first comment (one request). */
    async function addReview(review) {
        clearActionError();
        try {
            const response = await feedbackApi.createReview(ReviewAssembler.toCreateResource(review));
            reviews.value.push(ReviewAssembler.toEntityFromResource(response.data));
            return true;
        } catch (error) {
            actionError.value = toErrorMessage(error);
            return false;
        }
    }

    /** Updates the rating and creates, edits or removes the comment as needed. */
    async function updateReview(review) {
        clearActionError();
        const original = getReviewById(review.id);
        try {
            if (!original || original.rating !== review.rating) {
                await feedbackApi.updateReviewRating(review.id, ReviewAssembler.toRatingResource(review));
            }
            const hasText = review.comment.trim().length > 0;
            if (hasText && review.commentId) {
                if (!original || original.comment !== review.comment.trim()) {
                    await feedbackApi.updateComment(review.id, review.commentId, ReviewAssembler.toCommentResource(review));
                }
            } else if (hasText) {
                const commentResponse = await feedbackApi.addComment(review.id, ReviewAssembler.toCommentResource(review));
                review.commentId = commentResponse.data.id;
            } else if (review.commentId) {
                await feedbackApi.deleteComment(review.id, review.commentId);
                review.commentId = null;
            }
            review.comment = review.comment.trim();
            const index = reviews.value.findIndex(item => String(item.id) === String(review.id));
            if (index !== -1) reviews.value[index] = review;
            return true;
        } catch (error) {
            actionError.value = toErrorMessage(error);
            return false;
        }
    }

    /** Deletes the review (the platform also deletes its comments). */
    async function deleteReview(review) {
        clearActionError();
        try {
            await feedbackApi.deleteReview(review.id);
            reviews.value = reviews.value.filter(item => String(item.id) !== String(review.id));
            return true;
        } catch (error) {
            actionError.value = toErrorMessage(error);
            return false;
        }
    }

    return {
        reviews, tours, profiles, errors, actionError, loaded,
        fetchReviews, getReviewById, getTourTitle, getProfileByUserId, getUserName,
        clearActionError, addReview, updateReview, deleteReview
    };
});

export default useFeedbackStore;