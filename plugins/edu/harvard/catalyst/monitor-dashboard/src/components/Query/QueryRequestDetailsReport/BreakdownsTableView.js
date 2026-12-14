import React, { useState } from "react";
import {DataGrid} from "@mui/x-data-grid";
import "./BreakdownsTableView.scss";
import {Box} from "@mui/material";
import {QUERY_STATUSES} from "../../../models";

export const BreakdownsTableView = ({breakdowns}) => {
    const [paginationModel, setPaginationModel] = useState({ pageSize: 25, page: 0});

    const columns = [
        {
            field: 'description',
            headerName: 'Breakdown',
            headerClassName: "header",
            sortable: true,
            disableReorder: true,
            minWidth: 150,
            flex: 2,
        },
        {
            field: 'status',
            headerName: 'Status',
            headerClassName: "header",
            sortable: true,
            disableReorder: true,
            minWidth: 100,
            flex: 1,
            valueGetter: (qstatus) => {
                let queryStatus = qstatus.status.name;

                if(queryStatus === QUERY_STATUSES.statuses.UNKNOWN.name){
                    queryStatus = qstatus.i2b2Status;
                }
                return queryStatus;
            },
            renderCell: (param) => {
                let queryStatus = param.row.status.status.name;

                if(queryStatus === QUERY_STATUSES.statuses.UNKNOWN.name){
                    queryStatus = param.row.status.i2b2Status;
                }
                return (
                    <div className={"QueryStatus"}>
                        <div>{queryStatus}</div>
                    </div>
                );
            }
        },
        {
            field: 'runTime',
            headerName: 'Run Time',
            headerClassName: "headerNumeric",
            sortable: true,
            disableReorder: true,
            type: 'number',
            flex: 1,
            valueFormatter: (value) => {
                return value ? value + " secs" : "";
            }
        }
    ];


    const getRowId = (row) =>{
        return row.resultInstanceId;
    }

    return(
        <Box className={"BreakdownsTableView"}>
            <DataGrid
                style={{background:"white"}}
                className={"BreakdownsTableViewGrid"}
                rows={breakdowns}
                columns={columns}
                getRowId={getRowId}
                showCellVerticalBorder={true}
                disableRowSelectionOnClick
                initialState={{
                    sorting: {
                        sortModel: [{field:'name',sort:'desc'}]
                    }
                }}
                pageSizeOptions={[25, 50, 100]}
                paginationModel={paginationModel}
                onPaginationModelChange={setPaginationModel}
                getRowHeight={() => 'auto'}
            />
        </Box>
    )
}