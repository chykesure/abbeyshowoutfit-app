import TrackClient from "./TrackClient";

export const metadata = { title: "Track Your Order" };

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams;
  return <TrackClient initialOrder={order} />;
}
