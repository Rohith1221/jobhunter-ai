import { FullJob } from "../../../components/jobs";
export default async function Page({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	return <FullJob id={(await params).id} />;
}
