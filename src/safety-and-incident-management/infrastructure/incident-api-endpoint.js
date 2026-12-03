import {BaseEndpoint} from "../../shared/infrastructure/base-endpoint.js";
import {IncidentAssembler} from "./incident-assembler.js";

const incidentsEndpointPath = import.meta.env.VITE_INCIDENTS_ENDPOINT_PATH || '/incidents';

export class IncidentApiEndpoint extends BaseEndpoint {
    constructor(baseApi) {
        super(baseApi, incidentsEndpointPath);
        this.assembler = new IncidentAssembler();
    }
}