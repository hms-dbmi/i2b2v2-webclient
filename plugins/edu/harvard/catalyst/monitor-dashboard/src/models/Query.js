import PropTypes from "prop-types";
import {QueryStatus} from "./QueryStatus";
import {ExportRequest} from "./ExportRequest";
import {Breakdown} from "./Breakdown";

export const Query = ({
    id = null,
    queryInstanceId = null,
    name= "",
    project= "",
    dataRequests = [],
    breakdowns=[],
    startDate = null,
    deleteDate = null,
    patientCount = null,
    obfuscatedPatientCountStr= "",
    queryStatus= QueryStatus(),
    runTime=null,
    username,
} = {}) => ({
    id,
    queryInstanceId,
    name,
    project,
    dataRequests,
    breakdowns,
    startDate,
    deleteDate,
    patientCount,
    obfuscatedPatientCountStr,
    username,
    queryStatus,
    runTime
});

Query.propTypes = {
    id: PropTypes.number.isRequired,
    queryInstanceId: PropTypes.number.isRequired,
    name:  PropTypes.string.isRequired,
    project: PropTypes.number.isRequired,
    dataRequests: PropTypes.arrayOf(ExportRequest).isRequired,
    breakdowns: PropTypes.arrayOf(Breakdown).isRequired,
    startDate: PropTypes.instanceOf(Date).isRequired,
    deleteDate: PropTypes.instanceOf(Date).isRequired,
    patientCount: PropTypes.number.isRequired,
    obfuscatedPatientCountStr: PropTypes.string,
    userId:  PropTypes.string.isRequired,
    queryStatus: PropTypes.shape(QueryStatus),
    runTime: PropTypes.number.isRequired
}

