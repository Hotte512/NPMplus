import { HasPermission } from "src/components";
import LogViewer from "./LogViewer";

const Logs = () => (
	<HasPermission section="admin" permission="view" pageLoading loadingNoLogo>
		<LogViewer />
	</HasPermission>
);

export default Logs;
