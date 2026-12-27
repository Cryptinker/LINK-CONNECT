import { Tap } from "../../../components/tap";
export default async function Page({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await params;
  return <Tap publicId={publicId} />;
}
