/**
 * Checkpoint defined along a tour route.
 */
export class Checkpoint {
    constructor({
        id = null,
        name = '',
        xaxis = null,
        yaxis = null,
        order = 0,
        description = ''
    }) {
        this.id = id;
        this.name = name;
        this.xaxis = xaxis;
        this.yaxis = yaxis;
        this.order = order;
        this.description = description;
    }
}
