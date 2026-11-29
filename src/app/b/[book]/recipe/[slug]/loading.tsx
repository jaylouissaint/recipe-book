import { Loading, Skeleton } from "@/components/Feedback";

// While a recipe loads (one saved since the last deploy is made on first visit): its shape.
export default function RecipeLoading() {
  return (
    <Loading className="mx-auto max-w-5xl px-4 pt-16 pb-bar md:px-8">
      <Skeleton className="mx-auto aspect-[16/9] max-h-72 w-full rounded-card md:h-64" />
      <Skeleton className="mt-6 h-10 w-2/3" />
      <Skeleton className="mt-3 h-4 w-1/3" />
      <div className="mt-6 flex max-w-md gap-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16 flex-1 rounded-card" />
        ))}
      </div>
      <div className="mt-8 grid gap-x-12 gap-y-8 border-t border-divider pt-6 lg:grid-cols-[2fr_3fr]">
        {[0, 1].map((col) => (
          <div key={col} className="space-y-4">
            <Skeleton className="h-6 w-32" />
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-5 w-full" />
            ))}
          </div>
        ))}
      </div>
    </Loading>
  );
}
