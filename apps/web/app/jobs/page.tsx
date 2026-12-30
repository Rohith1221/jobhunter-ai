import { Suspense } from "react";
import Browse from "../../components/jobs";
import Loading from "../loading";
export default function Page() {
	return (
		<Suspense fallback={<Loading />}>
			<Browse />
		</Suspense>
	);
}
