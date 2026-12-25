import React from "react";
import { useLocation } from "react-router";
import { NavLink } from "src/components/NavLink";
import { canView, menuGroups } from "src/components/SiteMenu";
import { useUser } from "src/hooks";
import { T } from "src/locale";

// Hotte: second menu bar below the main menu while a page of a menu group with sub pages is open
// (e.g. Proxy Hosts, Upstreams, Access Lists). The dropdown in the main menu stays as it is.
export function HotteSubMenu() {
	const { data: user } = useUser("me");
	const { pathname } = useLocation();

	const group = menuGroups
		.flat()
		.find(
			(item) =>
				item.items?.length && [item, ...item.items].some((entry) => entry.to && pathname.startsWith(entry.to)),
		);
	if (!group) return null;
	const entries = [group, ...group.items].filter((entry) => entry.to && canView(entry, user));
	if (entries.length < 2) return null;

	return (
		<div className="border-bottom bg-body d-none d-lg-block">
			<div className="container-xl">
				<ul className="nav nav-pills py-1">
					{entries.map((entry) => (
						<li key={entry.to} className="nav-item">
							<NavLink to={entry.to} active={pathname.startsWith(entry.to)}>
								<span className="nav-link-icon d-inline-flex me-1">
									{React.createElement(entry.icon, { width: 18, height: 18 })}
								</span>
								<T id={entry.label} />
							</NavLink>
						</li>
					))}
				</ul>
			</div>
		</div>
	);
}
