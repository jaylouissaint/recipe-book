import { sourceLabel } from "@/lib/format";
import type { Recipe } from "@/lib/types";
import { BookIcon, CameraIcon, LinkIcon, PencilIcon } from "./Icons";

const ICONS = { link: LinkIcon, hand: PencilIcon, photo: CameraIcon, typed: BookIcon };

export default function SourceLine({ recipe, className = "" }: { recipe: Recipe; className?: string }) {
  const { kind, text } = sourceLabel(recipe);
  const Icon = ICONS[kind];
  return (
    <p className={`flex min-w-0 items-center gap-2 text-sm text-muted ${className}`}>
      <Icon className="size-4 shrink-0" />
      <span className="truncate">{text}</span>
    </p>
  );
}
