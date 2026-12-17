import { Query, StatusInfo, QUERY_STATUSES, QueryStatus } from "models";
import {QUERIES} from "../actions";
import {createSlice} from "@reduxjs/toolkit";
import {defaultState} from "../defaultState";
import {DateTime} from "luxon";
import {Breakdown, ExportRequest} from "../models";

export const queriesSlice = createSlice({
    name: QUERIES,
    initialState: defaultState.queries,
    reducers: {
        getAllQueries: state => {
            state.isFetching = true;
            state.statusInfo = StatusInfo();
        },
        getAllQueriesSucceeded: (state, { payload: { queryList } }) => {
            state.isFetching = false;
            state.statusInfo = StatusInfo({
                status: "SUCCESS"
            });

            let queries = [];
            queryList.map((query) => {
                const status = QUERY_STATUSES.convertI2b2Status(query.status);
                const startDate = DateTime.fromISO(query.startDate);
                const deleteDate = query.deleteDate?.length > 0 ? DateTime.fromISO(query.deleteDate).toJSDate() : null;

                let runTime = null;
                if(status === QUERY_STATUSES.statuses.ERROR || status === QUERY_STATUSES.statuses.FINISHED){
                    const endDate = DateTime.fromISO(query.endDate);
                    runTime = ((endDate - startDate) / 1000).toFixed(1);
                }

                queries.push(Query({
                    id: query.id,
                    queryInstanceId: query.queryInstanceId,
                    name: query.queryName,
                    dataRequests: query.dataRequests.map(request => {
                        return ExportRequest({
                            tableId: request.tableId,
                            resultInstanceId: request.resultInstanceId,
                            description: request.description,
                            isRPDO: request.isRPDO,
                        });
                    }),
                    breakdowns: query.breakdowns.map(breakdown => {
                        const status = QUERY_STATUSES.convertI2b2Status(breakdown.status);
                        let runTime = null;
                        if(breakdown.startDate && breakdown.endDate){
                            let startDate = DateTime.fromISO(breakdown.startDate);
                            let endDate = DateTime.fromISO(breakdown.endDate);
                            runTime = ((endDate - startDate) / 1000).toFixed(1);
                        }

                        return Breakdown({
                            resultInstanceId:  breakdown.resultInstanceId,
                            description: breakdown.description,
                            status: QueryStatus({status, i2b2Status: breakdown.status}),
                            runTime
                        })
                    }),
                    startDate: startDate.toJSDate(),
                    deleteDate: deleteDate,
                    patientCount: query.patientCount,
                    queryStatus: QueryStatus({
                        status: status,
                        i2b2Status: query.status,
                    }),
                    username: query.userId,
                    obfuscatedPatientCountStr: query.obfuscatedPatientCountStr,
                    project: query.projectId,
                    runTime: runTime,
                }));
            });
            queries.sort((a, b) => a.id - b.id);

            state.queryList = queries;
        },
        getAllQueriesFailed: (state, { payload: { errorMessage } }) => {
            state.isFetching = false;
            state.queryList = [];
            state.statusInfo = StatusInfo({
                status: "FAIL",
                errorMessage: errorMessage
            });
        }
    }
})

export const {
    getAllQueries,
    getAllQueriesSucceeded,
    getAllQueriesFailed,
} = queriesSlice.actions

export default queriesSlice.reducer