import { Link } from "react-router-dom";
import { IconType } from "react-icons";

/**
 * Report tile for the Reports landing page grid - same visual language as
 * pages/admin/home/_components/quick-nav-card.tsx (icon tile, hover border/bg, focus ring), but
 * kept as its own component since this page's cards always show a description line (quick nav
 * cards treat it as optional) and belong to this page's own `_components`, not a cross-page import.
 */
export default function ReportCard({ to, Icon, title, description }: { to: string; Icon: IconType; title: string; description: string }) {
  return (
    <Link
      to={to}
      className="flex items-start gap-3 rounded-lg border bg-white p-4 transition-colors hover:border-sky-200 hover:bg-sky-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
        <Icon size={20} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="truncate font-medium text-gray-800">{title}</p>
        <p className="text-xs leading-snug text-gray-500">{description}</p>
      </div>
    </Link>
  );
}
