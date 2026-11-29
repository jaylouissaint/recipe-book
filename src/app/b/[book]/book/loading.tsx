import { Loading, Skeleton } from "@/components/Feedback";

// While the book view loads: a page-shaped placeholder.
export default function BookLoading() {
  return (
    <Loading className="flex h-[calc(100dvh-8rem)] items-center justify-center p-4">
      <Skeleton className="aspect-[39/50] h-full max-w-full rounded-small" />
    </Loading>
  );
}
