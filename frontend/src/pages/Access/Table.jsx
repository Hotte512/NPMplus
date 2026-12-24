import { IconDotsVertical, IconPower, IconTrash } from "@tabler/icons-react";
import {
	createColumnHelper,
	createPaginatedRowModel,
	createSortedRowModel,
	rowPaginationFeature,
	rowSortingFeature,
	sortFn_alphanumeric,
	sortFn_datetime,
	sortFn_text,
	tableFeatures,
	useTable,
} from "@tanstack/react-table";
import {
	EditButton,
	EmptyData,
	GravatarFormatter,
	HasPermission,
	IdFormatter,
	ValueWithDateFormatter,
} from "src/components";
import { TableLayout } from "src/components/Table/TableLayout";
import { intl, T } from "src/locale";
import { showProxyHostModal } from "src/modals";
import { firstLine } from "src/modules/Notes";

// number of proxy hosts/locations listed per access list, the rest is in the tooltip
const USAGE_SHOWN = 3;

const features = tableFeatures({
	rowSortingFeature,
	sortedRowModel: createSortedRowModel(),
	rowPaginationFeature,
	paginatedRowModel: createPaginatedRowModel(),
	sortFns: {
		alphanumeric: sortFn_alphanumeric,
		datetime: sortFn_datetime,
		text: sortFn_text,
	},
});

export default function Table({
	data,
	isFetching,
	isFiltered,
	onEdit,
	onDelete,
	onToggle,
	onNew,
	groupBy,
	renderGroupLabel,
}) {
	const columnHelper = createColumnHelper();
	const columns = [
		columnHelper.accessor((row) => row.owner?.name, {
			id: "owner",
			header: intl.formatMessage({ id: "column.owner" }),
			cell: (info) => {
				const value = info.row.original.owner;
				return (
					<GravatarFormatter
						url={value ? value.avatar : ""}
						name={value ? value.name : intl.formatMessage({ id: "user.deleted" })}
					/>
				);
			},
			meta: {
				className: "w-1",
			},
		}),
		columnHelper.accessor((row) => row.name, {
			id: "name",
			header: intl.formatMessage({ id: "column.name" }),
			cell: (info) => {
				const value = info.row.original;
				return (
					<>
						<ValueWithDateFormatter value={value.name} createdOn={value.createdOn} />
						{value.npmplusEnabled === false ? (
							<span className="badge bg-orange-lt mt-1">
								<T id="access-list.switched-off" />
							</span>
						) : null}
						{firstLine(value.npmplusNotes) ? (
							<div className="small text-secondary mt-1 text-truncate">
								{firstLine(value.npmplusNotes)}
							</div>
						) : null}
					</>
				);
			},
		}),
		columnHelper.accessor((row) => row.items.length, {
			id: "items",
			header: intl.formatMessage({ id: "column.authorization" }),
			cell: (info) => <T id="access-list.auth-count" data={{ count: info.getValue() }} />,
		}),
		columnHelper.accessor((row) => row.clients.filter(({ address }) => address.toLowerCase() !== "all").length, {
			id: "clients",
			header: intl.formatMessage({ id: "column.access" }),
			cell: (info) => <T id="access-list.access-count" data={{ count: info.getValue() }} />,
		}),
		columnHelper.accessor((row) => row.npmplusGeoCountries.length, {
			id: "npmplusGeoCountries",
			header: intl.formatMessage({ id: "column.countries" }),
			cell: (info) =>
				info.row.original.npmplusGeoMode === "deny" && info.getValue() === 0 ? (
					<T id="disabled" />
				) : (
					<>
						<T id={`access-list.geo.${info.row.original.npmplusGeoMode}list`} /> ({info.getValue()})
					</>
				),
		}),
		columnHelper.accessor((row) => row.satisfyAny, {
			id: "satisfyAny",
			header: intl.formatMessage({ id: "column.satisfy" }),
			cell: (info) => <T id={info.getValue() ? "column.satisfy-any" : "column.satisfy-all"} />,
		}),
		columnHelper.accessor((row) => row.proxyHostCount, {
			id: "proxyHostCount",
			header: intl.formatMessage({ id: "proxy-hosts" }),
			cell: (info) => {
				const usage = info.row.original.npmplusUsage ?? [];
				if (usage.length === 0) {
					return <T id="proxy-hosts.count" data={{ count: info.getValue() }} />;
				}
				const label = (item) =>
					`${item.domainNames.join(", ")}${item.locationPath ? ` ${item.locationPath}` : ""}`;
				return (
					<div className="small" title={usage.map(label).join("\n")}>
						{usage.slice(0, USAGE_SHOWN).map((item) => (
							<div key={`${item.proxyHostId} ${item.locationPath}`}>
								<button
									type="button"
									className="btn btn-link p-0 text-start text-reset"
									onClick={() => showProxyHostModal(item.proxyHostId)}
								>
									{item.domainNames[0]}
									{item.domainNames.length > 1 ? ` +${item.domainNames.length - 1}` : ""}
								</button>
								{item.locationPath ? (
									<span className="text-secondary"> {item.locationPath}</span>
								) : null}
							</div>
						))}
						{usage.length > USAGE_SHOWN ? (
							<div className="text-secondary">
								<T id="access-list.used-by-more" data={{ count: usage.length - USAGE_SHOWN }} />
							</div>
						) : null}
					</div>
				);
			},
		}),
		columnHelper.accessor((row) => row.id, {
			id: "id",
			header: "ID",
			cell: (info) => <IdFormatter id={info.getValue()} notes={info.row.original.npmplusNotes} />,
			meta: {
				className: "text-end w-1",
			},
		}),
		columnHelper.display({
			id: "actions",
			cell: (info) => (
				<div className="d-flex justify-content-end gap-1">
					<EditButton section="accessLists" onClick={() => onEdit?.(info.row.original.id)} />
					<HasPermission section="accessLists" permission="manage" hideError>
						<span className="dropdown">
							<button
								type="button"
								title={intl.formatMessage(
									{ id: "object.actions" },
									{ object: intl.formatMessage({ id: "access-list" }), id: info.row.original.id },
								)}
								className="btn dropdown-toggle btn-action btn-sm px-1"
								data-bs-boundary="viewport"
								data-bs-toggle="dropdown"
								data-bs-popper-config='{"strategy":"fixed"}'
							>
								<IconDotsVertical />
							</button>
							<div className="dropdown-menu dropdown-menu-end">
								<span className="dropdown-header">
									<T
										id="object.actions-title"
										tData={{ object: "access-list" }}
										data={{ id: info.row.original.id }}
									/>
								</span>
								<button
									type="button"
									className="dropdown-item"
									onClick={() =>
										onToggle?.(info.row.original.id, info.row.original.npmplusEnabled === false)
									}
								>
									<IconPower size={16} />
									<T
										id={
											info.row.original.npmplusEnabled === false
												? "action.enable"
												: "action.disable"
										}
									/>
								</button>
								<button
									type="button"
									className="dropdown-item"
									onClick={() => {
										onDelete?.(info.row.original.id);
									}}
								>
									<IconTrash size={16} />
									<T id="action.delete" />
								</button>
							</div>
						</span>
					</HasPermission>
				</div>
			),
			meta: {
				className: "text-end w-1",
			},
		}),
	];

	const tableInstance = useTable({
		features,
		columns,
		data,
		getRowId: (row) => `${row.id}`,
		meta: {
			isFetching,
		},
		enableSortingRemoval: false,
		autoResetPageIndex: false,
		initialState: { pagination: { pageSize: 25 } },
	});

	return (
		<TableLayout
			tableInstance={tableInstance}
			isFiltered={isFiltered}
			groupBy={groupBy}
			renderGroupLabel={renderGroupLabel}
			emptyState={
				<EmptyData
					object="access-list"
					objects="access-lists"
					tableInstance={tableInstance}
					onNew={onNew}
					isFiltered={isFiltered}
					color="cyan"
					permissionSection="accessLists"
				/>
			}
		/>
	);
}
