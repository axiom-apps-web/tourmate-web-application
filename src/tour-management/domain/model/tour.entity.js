/**
 *
 * @class Tour
 */

export class Tour {
    /**
     *
     * @param {Object} params
     * @param {?number} [params.id=null]
     * @param {?number} [params.agencyId=null]
     * @param {string} [params.title='']
     * @param {string} [params.description='']
     * @param {string} [params.duration='']
     * @param {string} [params.difficulty='']
     * @param {number} [params.priceAmount=0.0]
     * @param {string} [params.priceCurrency='']
     * @param {string} [params.status='']
     */


    constructor(
        {
            id = null,
            agencyId = null,
            title = '',
            description = '',
            duration = '',
            difficultyLevel = '',
            amount = 0.0,
            currency= '',
            status= '',
            checkpoints = []}) {

        this.id = id;
        this.agencyId = agencyId;
        this.title = title;
        this.description = description;
        this.duration = duration;
        this.difficultyLevel = difficultyLevel;
        this.amount = amount;
        this.currency = currency;
        this.status = status;
        this.checkpoints = checkpoints;
    }
}