import PropTypes from "prop-types";
import {QueryStatus} from "./QueryStatus";

export const Breakdown = ({
    resultInstanceId = null,
    description= null,
    status= QueryStatus(),
    runTime= null
} = {}) => ({
    resultInstanceId,
    description,
    status,
    runTime
});

Breakdown.propTypes = {
    resultInstanceId: PropTypes.number,
    description: PropTypes.string.isRequired,
    status:PropTypes.shape(QueryStatus),
    runTime: PropTypes.number
};