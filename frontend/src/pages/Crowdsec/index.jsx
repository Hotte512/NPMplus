import { HasPermission } from "src/components";
import Crowdsec from "./Crowdsec";

const CrowdsecPage = () => (
	<HasPermission section="admin" permission="view" pageLoading loadingNoLogo>
		<Crowdsec />
	</HasPermission>
);

export default CrowdsecPage;
