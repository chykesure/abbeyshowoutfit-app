import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { EmptyState } from "@/components/ui";
import MeasurementsClient from "./MeasurementsClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Measurements" };

export default async function MeasurementsPage() {
  const user = await getSessionUser();
  if (!user?.customerId) return <EmptyState title="No customer profile linked" />;
  const measurements = await db.measurement.findMany({
    where: { customerId: user.customerId },
    orderBy: { createdAt: "desc" },
  });
  return <MeasurementsClient initial={JSON.parse(JSON.stringify(measurements))} />;
}
