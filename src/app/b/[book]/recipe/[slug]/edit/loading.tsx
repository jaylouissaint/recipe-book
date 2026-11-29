import { Loading, Skeleton } from "@/components/Feedback";

// While the writing page loads: the ruled page's shape.
export default function EditLoading() {
  return (
    <Loading className="mx-auto max-w-4xl px-4 pt-4 pb-bar md:px-12">
      <Skeleton className="mb-4 h-11 w-64 rounded-full" />
      <div className="space-y-4 rounded-small bg-paper p-6 shadow-paper md:p-8">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-16 w-72 max-w-full" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-6 w-full" />
        ))}
      </div>
    </Loading>
  );
}
