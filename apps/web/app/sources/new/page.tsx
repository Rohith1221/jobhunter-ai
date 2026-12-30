import { Suspense } from "react";
import Wizard from "../../../components/wizard";
import Loading from "../../loading";
export default function New() {
	return (
		<Suspense fallback={<Loading />}>
			<Wizard />
		</Suspense>
	);
}
