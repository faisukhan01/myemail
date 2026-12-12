import { Skeleton } from "@/components/ui/skeleton";

export default function CampaignDetailLoading() {
  return (
    <>
      <Skeleton className="mb-4 h-5 w-28" />
      <Skeleton className="mb-6 h-9 w-72" />
      <div className="grid grid-cols-3 gap-4">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>
      <Skeleton className="mt-8 h-64 w-full rounded-xl" />
    </>
  );
}
