import { Snowflake } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink text-frost-100"><Snowflake size={18} /></span>
      WarmCare
    </Link>
  );
}
