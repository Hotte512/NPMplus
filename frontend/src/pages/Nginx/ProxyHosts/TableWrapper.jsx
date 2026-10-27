import { IconColumns, IconSearch } from "@tabler/icons-react";
import { useState } from "react";
import { deleteProxyHost, toggleProxyHost } from "src/api/backend";
import { Alert, Button, HasPermission, LoadingPage } from "src/components";
import { useProxyHosts, useUpstreams } from "src/hooks";
import { intl, T } from "src/locale";
import { showDeleteConfirmModal, showProxyHostModal } from "src/modals";
import { baseDomain } from "src/modules/Domain";
import { forwardSummary } from "src/modules/Forward";
import { showError, showObjectSuccess } from "src/notifications";
import Table, { TOGGLEABLE_COLUMNS } from "./Table";

const GROUP_STORAGE_KEY = "npmplus.proxyHosts.groupBy";
const GROUP_MODES = ["group", "domain", "destination", "tag", "none"];

const loadGroupMode = () => {
	try {
		const v = localStorage.getItem(GROUP_STORAGE_KEY);
		if (v === "directory") return "group";
		return GROUP_MODES.includes(v) ? v : "group";
	} catch {
		return "group";
	}
};

const COLUMNS_STORAGE_KEY = "npmplus.proxyHosts.hiddenColumns";
const COLUMN_LABELS = {
	owner: "proxy-hosts.columns.owner",
	forwardHost: "column.destination",
	certificate: "column.ssl",
	accessList: "column.access",
	enabled: "column.status",
	id: "ID",
};

const loadHiddenColumns = () => {
	try {
		const v = JSON.parse(localStorage.getItem(COLUMNS_STORAGE_KEY) ?? "[]");
		return Array.isArray(v) ? v.filter((c) => TOGGLEABLE_COLUMNS.includes(c)) : [];
	} catch {
		return [];
	}
};

const groupKeyFns = {
	group: (item) => item.npmplusGroup ?? "",
	domain: (item) => baseDomain(item.domainNames?.[0]),
	destination: (item) => (item.forwardHost ?? "").split("/")[0].toLowerCase(),
	tag: (item) => item.npmplusTags?.[0] ?? "",
};

export default function TableWrapper() {
	const [searchText, setSearchText] = useState("");
	const [groupMode, setGroupMode] = useState(loadGroupMode);
	const [hiddenColumns, setHiddenColumns] = useState(loadHiddenColumns);
	const search = searchText.toLowerCase().trim();
	const [sorting, setSorting] = useState([{ id: "enabled", desc: false }]);
	const { isFetching, isPending, isError, error, data } = useProxyHosts([
		"owner",
		"access_lists",
		"certificate",
		"mtls_certificate",
	]);
	const { data: upstreams, isPending: upstreamsPending } = useUpstreams("proxy");

	// this can happen if someone deletes the last item while searching
	if (searchText !== "" && !data?.length) setSearchText("");

	if (isPending || upstreamsPending) {
		return <LoadingPage />;
	}

	if (isError) {
		return <Alert variant="danger">{error?.message}</Alert>;
	}

	const handleDisableToggle = async (id, enabled) => {
		try {
			await toggleProxyHost(id, enabled);
			showObjectSuccess("proxy-host", enabled ? "enabled" : "disabled");
		} catch (err) {
			showError(<T id={err.message} />);
		}
	};

	const isOwnHost = (host) =>
		host?.enabled &&
		host.domainNames.some((domain) => URL.parse(`http://${domain}`)?.hostname === location.hostname);

	let filtered = null;
	if (search) {
		filtered = data?.filter((item) => {
			const group = item.npmplusGroup.toLowerCase();
			return (
				item.domainNames.some((domain) => domain.toLowerCase().includes(search)) ||
				forwardSummary(item, upstreams).toLowerCase().includes(search) ||
				group.includes(search) ||
				item.npmplusDescription?.toLowerCase().includes(search) ||
				item.npmplusTags?.some((tag) => tag.toLowerCase().includes(search))
			);
		});
	}

	const displayedHosts = filtered ?? data ?? [];
	const groupBy = groupMode === "none" ? undefined : groupKeyFns[groupMode];
	// the group grouping only shows up once at least one host has a group
	const groupingActive = groupBy && (groupMode !== "group" || displayedHosts.some((item) => item.npmplusGroup));

	const changeGroupMode = (mode) => {
		setGroupMode(mode);
		try {
			localStorage.setItem(GROUP_STORAGE_KEY, mode);
		} catch {
			// storage unavailable, the choice just isn't remembered
		}
	};

	const toggleColumn = (column) => {
		const next = hiddenColumns.includes(column)
			? hiddenColumns.filter((c) => c !== column)
			: [...hiddenColumns, column];
		setHiddenColumns(next);
		try {
			localStorage.setItem(COLUMNS_STORAGE_KEY, JSON.stringify(next));
		} catch {
			// storage unavailable, the choice just isn't remembered
		}
	};

	const sharedTableProps = {
		upstreams,
		hiddenColumns,
		isFiltered: search,
		onTagClick: (tag) => setSearchText(tag),
		isFetching,
		sorting,
		onSortingChange: setSorting,
		onEdit: (id) => showProxyHostModal(id),
		onClone: (id) => showProxyHostModal(id, true),
		onDelete: (id) => {
			const host = data?.find((item) => item.id === id);
			showDeleteConfirmModal({
				title: <T id="object.delete" tData={{ object: "proxy-host" }} />,
				onConfirm: async () => {
					await deleteProxyHost(id);
					showObjectSuccess("proxy-host", "deleted");
				},
				children: isOwnHost(host) ? (
					<T id="proxy-host.self-warning" />
				) : (
					<T id="object.delete.content" tData={{ object: "proxy-host" }} />
				),
				subject: host?.domainNames.join(", "),
				details: host && forwardSummary(host),
			});
		},
		onDisableToggle: (id, enabled) => {
			const host = data?.find((item) => item.id === id);
			if (!isOwnHost(host)) return handleDisableToggle(id, enabled);
			showDeleteConfirmModal({
				tTitle: "action.disable",
				onConfirm: () => handleDisableToggle(id, enabled),
				children: <T id="proxy-host.self-warning" />,
				subject: host.domainNames.join(", "),
				details: forwardSummary(host, upstreams),
			});
		},
		onNew: () => showProxyHostModal("new"),
	};

	return (
		<div className="card mt-4">
			<div className="card-status-top bg-lime" />
			<div className="card-table">
				<div className="card-header">
					<div className="row w-full">
						<div className="col">
							<h2 className="mt-1 mb-0">
								<T id="proxy-hosts" />
							</h2>
						</div>
						<div className="col-md-auto col-sm-12">
							<div className="ms-auto d-flex flex-wrap btn-list">
								{data?.length ? (
									<div className="input-group input-group-sm input-group-flat w-auto">
										<span className="input-group-text">
											<IconSearch size={16} />
										</span>
										<input
											type="search"
											placeholder={intl.formatMessage({ id: "action.search" })}
											className="form-control"
											autoComplete="off"
											value={searchText}
											onChange={(e) => setSearchText(e.target.value)}
										/>
									</div>
								) : null}
								{data?.length ? (
									<select
										className="form-select form-select-sm w-auto"
										aria-label={intl.formatMessage({ id: "proxy-hosts.group-by" })}
										title={intl.formatMessage({ id: "proxy-hosts.group-by" })}
										value={groupMode}
										onChange={(e) => changeGroupMode(e.target.value)}
									>
										{GROUP_MODES.map((mode) => (
											<option key={mode} value={mode}>
												{intl.formatMessage({ id: "proxy-hosts.group-by" })}:{" "}
												{intl.formatMessage({ id: `proxy-hosts.group-by.${mode}` })}
											</option>
										))}
									</select>
								) : null}
								{data?.length ? (
									<div className="dropdown">
										<button
											type="button"
											className="btn btn-sm dropdown-toggle"
											data-bs-toggle="dropdown"
											data-bs-auto-close="outside"
											title={intl.formatMessage({ id: "proxy-hosts.columns" })}
										>
											<IconColumns size={16} className="me-1" />
											<T id="proxy-hosts.columns" />
										</button>
										<div className="dropdown-menu dropdown-menu-end">
											{TOGGLEABLE_COLUMNS.map((column) => (
												<label key={column} className="dropdown-item cursor-pointer">
													<input
														type="checkbox"
														className="form-check-input m-0 me-2"
														checked={!hiddenColumns.includes(column)}
														onChange={() => toggleColumn(column)}
													/>
													{column === "id"
														? "ID"
														: intl.formatMessage({ id: COLUMN_LABELS[column] })}
												</label>
											))}
										</div>
									</div>
								) : null}
								<HasPermission section="proxyHosts" permission="manage" hideError>
									{data?.length ? (
										<Button
											size="sm"
											className="btn-lime"
											onClick={() => showProxyHostModal("new")}
										>
											<T id="object.add" tData={{ object: "proxy-host" }} />
										</Button>
									) : null}
								</HasPermission>
							</div>
						</div>
					</div>
				</div>
				<Table
					data={displayedHosts}
					groupBy={groupingActive ? groupBy : undefined}
					renderGroupLabel={(key) =>
						key === "" ? (
							<T id={groupMode === "group" ? "proxy-host.no-group" : "proxy-hosts.group-by.other"} />
						) : (
							key
						)
					}
					{...sharedTableProps}
				/>
			</div>
		</div>
	);
}
