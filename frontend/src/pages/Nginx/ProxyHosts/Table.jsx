import { IconCopy, IconDotsVertical, IconFileText, IconPower, IconTrash } from "@tabler/icons-react";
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
import { Link } from "react-router";
import {
	AccessListFormatter,
	CertificateFormatter,
	EditButton,
	EmptyData,
	HasPermission,
	IdFormatter,
	StatusFormatter,
	UnifiDnsBadge,
} from "src/components";
import { TableLayout } from "src/components/Table/TableLayout";
import { formatDateTime, intl, T } from "src/locale";
import { reverseDomain } from "src/modules/Domain";
import { forwardSummary } from "src/modules/Forward";
import { firstLine } from "src/modules/Notes";

// some assigned access lists are switched off or suspended for this host
const pausedAccessLists = (host) =>
	host.npmplusAccessListType === "custom" &&
	(host.accessLists ?? []).some(
		(list) => list.npmplusEnabled === false || host.npmplusAccessListSuspended?.includes(list.id),
	);

// columns that can be hidden in the proxy host list, source and actions always stay
export const TOGGLEABLE_COLUMNS = ["owner", "forwardHost", "certificate", "accessList", "enabled", "id"];

const dateOnly = (value) => new Date(value).toLocaleDateString(undefined, { dateStyle: "medium" });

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
	upstreams,
	data,
	isFetching,
	onEdit,
	onClone,
	onDelete,
	onDisableToggle,
	onNew,
	isFiltered,
	sorting,
	onSortingChange,
	showHeader,
	groupBy,
	renderGroupLabel,
	onTagClick,
	hiddenColumns,
}) {
	const columnHelper = createColumnHelper();
	const columns = [
		columnHelper.accessor((row) => row.owner?.name, {
			id: "owner",
			header: intl.formatMessage({ id: "column.owner" }),
			cell: (info) => {
				const value = info.row.original.owner;
				const name = value ? value.name : intl.formatMessage({ id: "user.deleted" });
				return (
					<span
						title={name}
						className="avatar avatar-sm avatar-square"
						style={{ backgroundImage: `url(${value?.avatar || "/images/default-avatar.jpg"})` }}
					/>
				);
			},
			meta: {
				className: "w-1",
			},
		}),
		columnHelper.accessor((row) => reverseDomain(row.domainNames[0]), {
			id: "domainNames",
			header: intl.formatMessage({ id: "column.source" }),
			sortFn: "text",
			cell: (info) => {
				const value = info.row.original;
				return (
					<>
						<div className="d-flex flex-wrap align-items-center gap-1">
							{value.domainNames.map((domain) => (
								<a
									key={domain}
									href={`${Number.isInteger(value.certificateId) ? "https" : "http"}://${domain}`}
									target="_blank"
									rel="noopener"
									onClick={domain.includes("*") ? (e) => e.preventDefault() : undefined}
									className="badge font-monospace"
								>
									{domain}
								</a>
							))}
							<UnifiDnsBadge host={value} />
							{value.npmplusTags?.map((tag) => (
								<button
									key={tag}
									type="button"
									className="badge bg-azure-lt border-0 cursor-pointer"
									onClick={() => onTagClick?.(tag)}
								>
									{tag}
								</button>
							))}
						</div>
						<div className="small text-secondary mt-1">
							{firstLine(value.npmplusNotes) ? <>{firstLine(value.npmplusNotes)} · </> : null}
							<span title={formatDateTime(value.createdOn)}>{dateOnly(value.createdOn)}</span>
						</div>
					</>
				);
			},
		}),
		columnHelper.accessor((row) => (row.forwardScheme === "empty" ? "" : forwardSummary(row, upstreams)), {
			id: "forwardHost",
			header: intl.formatMessage({ id: "column.destination" }),
			sortFn: "text",
			cell: (info) => {
				const locationCount = info.row.original.locations.filter(({ enabled }) => enabled).length;
				return (
					<>
						{info.row.original.forwardScheme === "path" ||
						info.row.original.forwardHost.startsWith("cu_") ||
						info.row.original.forwardHost.startsWith("up_") ||
						!info.getValue() ? (
							info.getValue()
						) : (
							<a href={info.getValue()} target="_blank" rel="noopener">
								{info.getValue()}
							</a>
						)}
						{locationCount > 0 && (
							<div className="text-secondary small">
								+ <T id="locations.count" data={{ count: locationCount }} />
							</div>
						)}
					</>
				);
			},
		}),
		columnHelper.accessor((row) => row.certificate?.provider ?? (row.certificateId === 0 ? "dummy" : "http-only"), {
			id: "certificate",
			header: intl.formatMessage({ id: "column.ssl" }),
			cell: (info) => (
				<CertificateFormatter
					certificate={info.row.original.certificate}
					certificateId={info.row.original.certificateId}
					mtlsCertificate={info.row.original.mtlsCertificate}
					mtlsVerifyClientOptional={info.row.original.npmplusMtlsVerifyClientOptional}
				/>
			),
		}),
		columnHelper.accessor(
			(row) => {
				const { accessLists } = row;
				const triggerLabel = intl.formatMessage({
					id: row.npmplusAccessListType === "custom" ? "access-list.custom" : "access-list.public",
				});
				if (accessLists.length === 1) {
					return accessLists[0].name;
				}
				if (row.npmplusAccessListType !== "custom" && row.npmplusAuthRequest !== "none") {
					return row.npmplusAuthRequest;
				}
				return triggerLabel;
			},
			{
				id: "accessList",
				header: intl.formatMessage({ id: "column.access" }),
				cell: (info) => (
					<>
						<AccessListFormatter
							access={info.row.original.accessLists}
							authRequest={info.row.original.npmplusAuthRequest}
							locations={info.row.original.locations}
						/>
						{pausedAccessLists(info.row.original) ? (
							<span className="badge bg-orange-lt ms-1">
								<T id="access-list.suspended" />
							</span>
						) : null}
					</>
				),
			},
		),
		columnHelper.accessor(
			(row) => {
				if (!row.enabled) return "3disabled";
				if (row.npmplusNginxOnline) return "2online";
				return "1offline";
			},
			{
				id: "enabled",
				header: intl.formatMessage({ id: "column.status" }),
				cell: (info) => {
					const value = info.row.original;
					return (
						<StatusFormatter
							enabled={value.enabled}
							nginxOnline={value.npmplusNginxOnline}
							nginxErr={value.npmplusNginxErr}
						/>
					);
				},
			},
		),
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
					<EditButton section="proxyHosts" onClick={() => onEdit?.(info.row.original.id)} />
					<HasPermission section="proxyHosts" permission="manage" hideError>
						<span className="dropdown">
							<button
								type="button"
								title={intl.formatMessage(
									{ id: "object.actions" },
									{ object: intl.formatMessage({ id: "proxy-host" }), id: info.row.original.id },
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
										tData={{ object: "proxy-host" }}
										data={{ id: info.row.original.id }}
									/>
								</span>
								<HasPermission section="admin" permission="view" hideError>
									<Link
										className="dropdown-item"
										to={`/admin/logs?source=access&host=${info.row.original.id}`}
									>
										<IconFileText size={16} />
										<T id="logs" />
									</Link>
								</HasPermission>
								<button
									type="button"
									className="dropdown-item"
									onClick={() => {
										onClone?.(info.row.original.id);
									}}
								>
									<IconCopy size={16} />
									<T id="action.clone" />
								</button>
								<button
									type="button"
									className="dropdown-item"
									onClick={() => {
										onDisableToggle?.(info.row.original.id, !info.row.original.enabled);
									}}
								>
									<IconPower size={16} />
									<T id={info.row.original.enabled ? "action.disable" : "action.enable"} />
								</button>
								<div className="dropdown-divider" />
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
	const visibleColumns = columns.filter((column) => !hiddenColumns?.includes(column.id));

	const tableInstance = useTable({
		features,
		columns: columnHelper.columns(visibleColumns),
		data,
		getRowId: (row) => `${row.id}`,
		meta: {
			isFetching,
		},
		enableSortingRemoval: false,
		autoResetPageIndex: false,
		initialState: { pagination: { pageSize: 25 } },
		state: { sorting },
		onSortingChange,
	});

	return (
		<TableLayout
			tableInstance={tableInstance}
			className="table-sm"
			isFiltered={isFiltered}
			showHeader={showHeader}
			groupBy={groupBy}
			renderGroupLabel={renderGroupLabel}
			emptyState={
				<EmptyData
					object="proxy-host"
					objects="proxy-hosts"
					tableInstance={tableInstance}
					onNew={onNew}
					isFiltered={isFiltered}
					color="lime"
					permissionSection="proxyHosts"
				/>
			}
		/>
	);
}
