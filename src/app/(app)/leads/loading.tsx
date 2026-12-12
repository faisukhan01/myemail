import { Skeleton } from "@/components/ui/skeleton";

export default function LeadsLoading() {
  return (
    <>
      <Skeleton className="mb-6 h-8 w-32" />
      <Skeleton className="mb-4 h-10 w-full" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </>
  );
}
