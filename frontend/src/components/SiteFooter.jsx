import { IconBook, IconBrandGithub } from "@tabler/icons-react";
import { Link } from "react-router";
import { useCheckVersion } from "src/hooks";
import { intl, T } from "src/locale";

export function SiteFooter() {
	const { data: versionData } = useCheckVersion();

	const version = versionData?.current || "";
	// Hotte build: version 2026.12.16-1, upstream develop-<commit> or a release tag
	const changelog = `https://github.com/Hotte512/NPMplus/blob/claude/hotte-ci/CHANGELOG.md#${version.split("-")[0].replaceAll(".", "-")}`;
	const upstream = versionData?.upstream || "";
	const upstreamLink = upstream.startsWith("develop-")
		? `https://github.com/ZoeyVid/NPMplus/commits/${upstream.slice("develop-".length)}`
		: `https://github.com/ZoeyVid/NPMplus/releases/tag/${upstream}`;

	return (
		<footer className="footer d-print-none py-3">
			<div className="container-xl">
				<div className="row text-center align-items-center flex-row-reverse">
					<div className="col-lg-auto ms-lg-auto">
						<ul className="list-inline list-inline-dots mb-0">
							<li className="list-inline-item">
								<Link to="/swagger" className="link-secondary">
									<IconBook className="icon icon-inline me-1" />
									API
								</Link>
							</li>
							<li className="list-inline-item">
								<a
									href="https://github.com/ZoeyVid/NPMplus"
									target="_blank"
									className="link-secondary"
									rel="noopener"
								>
									<IconBrandGithub className="icon icon-inline me-1" />
									<T id="footer.github" />
								</a>
							</li>
						</ul>
					</div>
					<div className="col-12 col-lg-auto mt-3 mt-lg-0">
						<ul className="list-inline list-inline-dots mb-0">
							<li className="list-inline-item">© {new Date().getFullYear()} AGPL-3.0 (and MIT)</li>
							<li className="list-inline-item">
								<a href="https://jc21.com" rel="noreferrer" target="_blank" className="link-secondary">
									jc21.com
								</a>
							</li>
							<li className="list-inline-item">
								<a
									href="https://github.com/ZoeyVid"
									rel="noreferrer"
									target="_blank"
									className="link-secondary"
								>
									ZoeyVid
								</a>
							</li>
							<li className="list-inline-item">
								<T id="footer.theme-by" />{" "}
								<a href="https://tabler.io" rel="noreferrer" target="_blank" className="link-secondary">
									Tabler
								</a>
							</li>
							<li className="list-inline-item">
								<a href={changelog} className="link-secondary" target="_blank" rel="noopener">
									Hotte {version}
								</a>
								{versionData?.channel && versionData.channel !== "main" ? (
									<span className="text-secondary">
										{" "}
										({versionData.channel === "stable" ? "stable" : <T id="footer.hotte-pinned" />})
									</span>
								) : null}
							</li>
							<li className="list-inline-item">
								<T
									id="footer.hotte-based-on"
									data={{
										npmplus: (
											<a
												href="https://github.com/ZoeyVid/NPMplus"
												className="link-secondary fw-bold"
												target="_blank"
												rel="noopener"
											>
												NPMplus
											</a>
										),
										author: (
											<a
												href="https://github.com/ZoeyVid"
												className="link-secondary fw-bold"
												target="_blank"
												rel="noopener"
											>
												ZoeyVid
											</a>
										),
									}}
								/>
								{upstream ? (
									<>
										{" "}
										(
										<a
											href={upstreamLink}
											className="link-secondary"
											target="_blank"
											rel="noopener"
										>
											{upstream}
										</a>
										)
									</>
								) : null}
							</li>
							{versionData?.channelSet === false && (
								<li className="list-inline-item">
									<a
										href="https://github.com/Hotte512/NPMplus/blob/claude/hotte-ci/docs/installation.md#erneut-ausführen-updates-deinstallation"
										className="link-warning"
										target="_blank"
										rel="noopener"
										title={intl.formatMessage({ id: "footer.hotte-no-channel.title" })}
									>
										<T id="footer.hotte-no-channel" />
									</a>
								</li>
							)}
							{versionData?.updateAvailable && (
								<li className="list-inline-item">
									<a
										href="https://github.com/Hotte512/NPMplus/blob/claude/hotte-ci/CHANGELOG.md"
										className="link-warning fw-bold"
										target="_blank"
										rel="noopener"
									>
										<T id="update-available" data={{ latestVersion: versionData.latest }} />
									</a>
								</li>
							)}
						</ul>
					</div>
				</div>
			</div>
		</footer>
	);
}
