/* globals i2b2 */
import {all, takeLatest, put, call} from "redux-saga/effects";
import {getAllQueriesSucceeded, getAllQueriesFailed} from "../reducers/queriesSlice";
import {decode} from 'html-entities';

import {
    GET_ALL_QUERIES
} from "../actions";
import {parseXml} from "../utilities/parseXml";
import {DateTime} from "luxon";

const getAllQueryListRequest = (projectId, dataSource, fetchSetting, showDeleted) => {
    let request_type = "CRC_QRY_getQueryMasterList_fromGroupId";

    let data = {
        crc_max_records: -1,
        crc_user_type: request_type,
        group_id: projectId,
        crc_user_by: '',
        datasource: '',
        include_query_instance: true,
        master_type_cd_xml: '',
        show_deleted: showDeleted,
        constrain_by_date_xml: ''
    };

    if(dataSource){
        data.group_id = '';
        data.datasource = dataSource;
    }

    switch (fetchSetting.type) {
        case "date": {
            const now = DateTime.now();
            const nDaysAgo = now.minus({ days: fetchSetting.value });
            data.constrain_by_date_xml = '<constrain_by_date><date_from>' + nDaysAgo.toISO() + '</date_from></constrain_by_date>';
            break;
        }
        case "size": {
            data.crc_max_records = fetchSetting.value;
            break;
        }
        default: {
            console.warn("Query fetch type ", fetchSetting.type, " not found");
        }
    }

    return i2b2.ajax.CRC.getFilteredQueryMasterList_fromUserId(data).then((xmlString) => parseXml(xmlString)).catch((err) => err);
};

const getObfuscatedCountStringRequest = (query) => {
    return i2b2.authorizedTunnel.function["i2b2.CRC.QueryStatus.obfuscateFloorDisplayNumber"](query.patientCount).then((obfuscatedCountStr) => {
            return {
                ...query,
                obfuscatedPatientCountStr: obfuscatedCountStr
            };
        }).catch(e => {
        console.error("Error getting obfuscated count string. Error" + e);
    });
}

const parseAllQueryListXml = (queryListXml) => {
    let exportRequestList = [];

    let queryMasters = queryListXml.getElementsByTagName('query_master');
    for (let i = 0; i < queryMasters.length; i++) {
        const query = queryMasters[i];
        let queryId = query.getElementsByTagName('query_master_id');
        let queryName = query.getElementsByTagName('name');
        let userId = query.getElementsByTagName('user_id');
        let queryInstanceTypeList = query.getElementsByTagName('query_instance_type');
        let projectId = query.getElementsByTagName('group_id');
        let deleteDate = query.getElementsByTagName('delete_date');

        if(userId.length > 0 && userId[0].childNodes.length !== 0
            && queryId.length > 0 &&  queryId[0].childNodes.length !== 0
            && queryName.length > 0 && queryName[0].childNodes.length !== 0
            && queryInstanceTypeList.length > 0 && queryInstanceTypeList[0].childNodes.length !== 0
            && projectId.length > 0 && projectId[0].childNodes.length !== 0){
            userId = userId[0].childNodes[0].nodeValue;
            queryId = queryId[0].childNodes[0].nodeValue;
            queryName = decode(queryName[0].childNodes[0].nodeValue);
            projectId = projectId[0].childNodes[0].nodeValue;
            deleteDate = deleteDate.length > 0 && deleteDate[0].childNodes.length !== 0 ? deleteDate[0].childNodes[0].nodeValue : '';

            let status = '';
            let patientCount = null;
            let requestList = [];
            let breakdownsList = [];
            let resultInstanceId = null;
            let queryInstanceId = null;
            let startDate = null;
            let endDate = null;
            let latestEndDate = null;
            for (let i = 0; i < queryInstanceTypeList.length; i++) {
                const queryInstanceType = queryInstanceTypeList[0];
                queryInstanceId = queryInstanceType.getElementsByTagName('query_instance_id');
                queryInstanceId = queryInstanceId.length > 0 && queryInstanceId[0].childNodes.length !== 0 ? queryInstanceId[0].childNodes[0].nodeValue : null;
                status = queryInstanceType.getElementsByTagName('batch_mode');
                status = status.length > 0 && status[0].childNodes.length !== 0 ? status[0].childNodes[0].nodeValue : '';
                startDate = query.getElementsByTagName('start_date');
                startDate = startDate.length > 0 && startDate[0].childNodes.length !== 0 ? startDate[0].childNodes[0].nodeValue : '';
                endDate = query.getElementsByTagName('end_date');
                endDate = endDate.length > 0 && endDate[0].childNodes.length !== 0 ? endDate[0].childNodes[0].nodeValue : '';

                let queryResultInstanceTypeList =  queryInstanceType.getElementsByTagName('query_result_instance_type');
                for (let i = 0; i < queryResultInstanceTypeList.length; i++) {
                    const queryResultInstanceType = queryResultInstanceTypeList[i];
                    let resultInstanceId =  queryResultInstanceType.getElementsByTagName('result_instance_id');
                    resultInstanceId = resultInstanceId.length > 0 ? resultInstanceId[0].childNodes[0].nodeValue: null;
                    let queryResultType = queryResultInstanceType.getElementsByTagName('query_result_type');
                    let queryStatusType = queryResultInstanceType.getElementsByTagName('query_status_type');

                    let resultEndDate = queryResultInstanceType.getElementsByTagName('end_date');
                    resultEndDate = resultEndDate.length > 0 && resultEndDate[0].childNodes.length !== 0 ? resultEndDate[0].childNodes[0].nodeValue : '';

                    let visualAttributeType = null;
                    if(queryResultType.length > 0){
                        queryResultType =  queryResultType[0];
                        visualAttributeType = queryResultType.getElementsByTagName('visual_attribute_type');
                        visualAttributeType = visualAttributeType.length > 0 && visualAttributeType[0].childNodes.length !== 0 ? visualAttributeType[0].childNodes[0].nodeValue : null;
                        let queryResultTypeName = queryResultType.getElementsByTagName('name');
                        if(queryResultTypeName.length > 0 && queryResultTypeName[0].childNodes.length !== 0) {
                            queryResultTypeName = queryResultTypeName[0].childNodes[0].nodeValue;
                        }
                        if(queryResultTypeName === "PATIENT_COUNT_XML"){
                            patientCount = queryResultInstanceType.getElementsByTagName('set_size');
                            patientCount = patientCount.length > 0 && patientCount[0].childNodes.length !== 0 ? patientCount[0].childNodes[0].nodeValue : '';
                        }

                        if(visualAttributeType.toUpperCase() === "LU" || visualAttributeType.toUpperCase() === "LP"
                            || visualAttributeType.toUpperCase() === "LR") {
                            let request = {resultInstanceId};

                            let requestDescription = queryResultType.getElementsByTagName('description');
                            if(queryResultTypeName.length > 0) {
                                const tableId = parseInt(queryResultTypeName.replace("RPDO_", ""));
                                if(!isNaN(tableId)){
                                    request.tableId = tableId;
                                    request.isRPDO = queryResultTypeName.toUpperCase().includes("RPDO_");
                                }
                            }
                            if(requestDescription.length > 0 && requestDescription[0].childNodes.length !== 0) {
                                request.description = decode(requestDescription[0].childNodes[0].nodeValue);
                                requestList.push(request);
                            }
                        }else{
                            let breakdownDescription = queryResultType.getElementsByTagName('description');
                            let breakdownStartDate = queryResultInstanceType.getElementsByTagName('start_date');
                            let breakdownEndDate = queryResultInstanceType.getElementsByTagName('end_date');

                            if(queryResultTypeName !== "PATIENT_COUNT_XML" && breakdownDescription.length > 0 && breakdownDescription[0].childNodes.length !== 0) {
                                let breakdown = {resultInstanceId, name: queryResultTypeName};

                                breakdown.description = decode(breakdownDescription[0].childNodes[0].nodeValue);

                                if(queryStatusType.length > 0){
                                    let queryStatusTypeName = queryStatusType[0].getElementsByTagName('name');
                                    if(queryStatusTypeName.length > 0 && queryStatusTypeName[0].childNodes.length !== 0) {
                                        queryStatusTypeName = queryStatusTypeName[0].childNodes[0].nodeValue;
                                        breakdown.status = queryStatusTypeName;
                                    }
                                }

                                if(breakdownStartDate.length >0){
                                    breakdown.startDate = breakdownStartDate[0].childNodes[0].nodeValue;
                                }

                                if(breakdownEndDate.length > 0){
                                    breakdown.endDate = breakdownEndDate[0].childNodes[0].nodeValue;
                                }
                                breakdownsList.push(breakdown);
                            }

                            if(resultEndDate.length > 0) {
                                if(latestEndDate !== null && DateTime.fromISO(resultEndDate) > DateTime.fromISO(latestEndDate)){
                                    latestEndDate = resultEndDate;
                                }

                                if(latestEndDate === null){
                                    latestEndDate = resultEndDate;
                                }
                            }
                        }
                    }
                }
            }
            exportRequestList.push({id: queryId, queryName, queryInstanceId, startDate, endDate: latestEndDate, status, patientCount, userId, dataRequests: requestList, breakdowns: breakdownsList, resultInstanceId, projectId, deleteDate});
        }
    }

    return exportRequestList;
}

const hasXmlErrorStatus = (responseXml) => {
    let hasErrors = false;
    let condition = responseXml.getElementsByTagName('condition');
    if(condition.length > 0 && condition[0].childNodes.length !== 0){
        const type = condition[0].getAttribute('type');
        if(type && type.toUpperCase() === "ERROR"){
            hasErrors = true;
            const errorMsg = condition[0].childNodes[0].nodeValue;
            console.error("There was an error getting the list of queries: ", errorMsg);
        }
    }

    return hasErrors
}

export function* doGetAllQueries(action) {
    console.log("getting all queries...");
    const { projectId, dataSource, isObfuscated, fetchSetting, showDeleted } = action.payload;

    try {
        let response = yield call(getAllQueryListRequest, projectId, dataSource, fetchSetting, showDeleted);
        if (!response.error && !hasXmlErrorStatus(response)) {
            let queryList = yield parseAllQueryListXml(response);

            if(isObfuscated) {
                const getObfuscatedCountStringRequestList = queryList.map(query => call(getObfuscatedCountStringRequest, query));
                const queriesWithObfuscatedCountString = yield all(getObfuscatedCountStringRequestList);
                yield put(getAllQueriesSucceeded({queryList: queriesWithObfuscatedCountString}));
            }
            else{
                yield put(getAllQueriesSucceeded({queryList}));
            }
        }
        else {
            yield put(getAllQueriesFailed({errorMessage: "There was an error getting the list of queries for project ", projectId}));
            if(dataSource) {
                console.error("There was an error getting the list of queries for datasource ", dataSource, ". Error: " , response);
            }else{
                console.error("There was an error getting the list queries for project ", projectId, ". Error: ", response);
            }
        }
    } catch (error) {
        yield put(getAllQueriesFailed({errorMessage: "There was an error getting the list of queries for project ", projectId}));
        if(dataSource) {
            console.error("There was an error getting the list of queries for datasource ", dataSource, ". Error: " , error);
        }else{
            console.error("There was an error getting the list of queries for project ", projectId, ". Error: " , error);
        }
    } finally {
        const msg = `get all queries thread closed`;
        yield msg;
    }
}


export function* getAllQueriesSaga() {
    yield takeLatest(GET_ALL_QUERIES, doGetAllQueries);
}