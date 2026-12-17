import React, {useEffect} from "react";
import {Box,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TableSortLabel} from "@mui/material";
import { visuallyHidden } from '@mui/utils';
import {QUERY_STATUSES} from "../../../models";
import "./BreakdownsTableView.scss";

export const BreakdownsTableView = ({breakdowns}) => {
        const [order, setOrder] = React.useState('desc');
        const [orderBy, setOrderBy] = React.useState('date');
        const [sortedBreakdowns, setSortedBreakdowns] = React.useState([]);

        const headCells = [
            {
                id: 'description',
                numeric: false,
                disablePadding: false,
                label: 'Breakdown',
            },
            {
                id: 'status',
                numeric: false,
                disablePadding: false,
                label: 'Status',
            },
            {
                id: 'runTime',
                numeric: false,
                disablePadding: false,
                label: 'Run Time',
            },
        ];

        const EnhancedTableHead = (props) => {
            const { order, orderBy, onRequestSort } =
                props;
            const createSortHandler = (property) => (event) => {
                onRequestSort(event, property);
            };

            return (
                <TableHead className={"header"}>
                    <TableRow className={"header"}>
                        {headCells.map((headCell) => (
                            <TableCell
                                key={headCell.id}
                                align={headCell.numeric ? 'right' : 'left'}
                                padding={headCell.disablePadding ? 'none' : 'normal'}
                                sortDirection={orderBy === headCell.id ? order : false}
                            >
                                <TableSortLabel
                                    active={orderBy === headCell.id}
                                    direction={orderBy === headCell.id ? order : 'asc'}
                                    onClick={createSortHandler(headCell.id)}
                                >
                                    {headCell.label}
                                    {orderBy === headCell.id ? (
                                        <Box component="span" sx={visuallyHidden}>
                                            {order === 'desc' ? 'sorted descending' : 'sorted ascending'}
                                        </Box>
                                    ) : null}
                                </TableSortLabel>
                            </TableCell>
                        ))}
                    </TableRow>
                </TableHead>
            );
        }

        const handleRequestSort = (event, property) => {
            const isAsc = orderBy === property && order === 'asc';
            setOrder(isAsc ? 'desc' : 'asc');
            setOrderBy(property);

            const resortedBreakdowns = [...sortedBreakdowns].sort(getComparator(order,property));
            setSortedBreakdowns(resortedBreakdowns);
        };

        const descendingComparator = (a, b, orderBy) => {
            let itemA = a[orderBy];
            let itemB  = b[orderBy];

            if(orderBy === "status" && a[orderBy].status && b[orderBy].status){
                itemA = a[orderBy].status.name;
                itemB = b[orderBy].status.name;
            }

            if(orderBy === "runTime"){
                itemA = Number(a[orderBy]);
                itemB = Number(b[orderBy]);
            }

            if(orderBy === "date"){

            }

            if (itemB > itemA) {
                return -1;
            }
            if (itemB < itemA) {
                return 1;
            }
            return 0;
        }

    const getComparator = (order, orderBy) => {
        return order === 'desc'
            ? (a, b) => descendingComparator(a, b, orderBy)
            : (a, b) => -descendingComparator(a, b, orderBy);
    }

    useEffect(() => {
        if(breakdowns.length > 0){
            setSortedBreakdowns(breakdowns);
        }
    }, [breakdowns]);

    return (
        <Box className={"BreakdownsTableView"} style={{display: 'flex', flexDirection: 'column'}}>
            <TableContainer component={Paper} sx={{ maxHeight: 250 }}>
                <Table stickyHeader sx={{ minWidth: 50 }} size="small" aria-label="simple table">
                    <EnhancedTableHead
                        order={order}
                        orderBy={orderBy}
                        onRequestSort={handleRequestSort}
                        rowCount={sortedBreakdowns.length}
                    />
                    <TableBody>
                        {sortedBreakdowns.map((row) => (
                            <>
                                <TableRow
                                    key={row.description}
                                    sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
                                >
                                    <TableCell className={"descriptionColumnNoExpand mainNoBorder"} component="td" scope="row" title={row.description}>

                                        <div className={"descriptionColumnLabel"}>
                                            {row.description}
                                        </div>
                                    </TableCell>
                                    <TableCell component="td" scope="row">
                                        {row.status.status === QUERY_STATUSES.statuses.UNKNOWN ? row.status.i2b2Status: row.status.status.name}
                                    </TableCell>
                                    <TableCell align="left">
                                        { row.status.status !== QUERY_STATUSES.statuses.PROCESSING && row.runTime ? row.runTime + " secs" :  ""}
                                    </TableCell>
                                </TableRow>
                            </>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>
        </Box>
    )
}