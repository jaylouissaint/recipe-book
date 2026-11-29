import { Loading, Skeleton } from "@/components/Feedback";

// While Start Cooking loads: the full-screen page's shape.
export default function CookLoading() {
  return (
    <Loading className="fixed inset-0 z-50 bg-page px-6 py-16 md:px-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <Skeleton className="h-10 w-2/3" />
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    </Loading>
  );
}
