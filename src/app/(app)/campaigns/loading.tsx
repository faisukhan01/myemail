import { Skeleton } from "@/components/ui/skeleton";

export default function CampaignsLoading() {
  return (
    <>
      <Skeleton className="mb-6 h-8 w-40" />
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="mb-4 h-28 w-full rounded-xl" />
      ))}
    </>
  );
}
