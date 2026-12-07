import { Link } from 'react-router-dom';
import type { Cat } from '../types/kmerch';
import { formatAge, formatRupiah } from '../lib/format';
import { StatusBadge } from './StatusBadge';

export function CatCard({ cat }: { cat: Cat }) {
  const isAvailable = cat.status === 'AVAILABLE';

  return (
    <article className="group flex flex-col rounded-2xl bg-white p-4 shadow-[var(--shadow-kmerch-card)] transition-transform duration-200 hover:-translate-y-1">
      <Link to={`/cats/${cat.slug}`} className="block overflow-hidden rounded-xl bg-surface-muted">
        <img
          src={cat.primary_photo_url}
          alt={`${cat.name} — Kucing ${cat.breed}`}
          loading="lazy"
          className={`aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
            !isAvailable ? 'opacity-75 grayscale-[20%]' : ''
          }`}
        />
      </Link>

      <div className="mt-4 flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/cats/${cat.slug}`}
            className="font-display text-xl font-bold text-charcoal transition-colors hover:text-terracotta"
          >
            {cat.name}
          </Link>
          <StatusBadge status={cat.status} />
        </div>

        <p className="mt-1.5 text-xs font-semibold text-charcoal">
          {cat.breed} • {cat.gender} • {formatAge(cat.age_months)}
        </p>

        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-text-muted">
          {cat.health_vaccination}
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="font-display text-lg font-extrabold text-terracotta">
            {formatRupiah(cat.price_idr)}
          </span>
          <Link
            to={`/cats/${cat.slug}`}
            className="inline-flex items-center justify-center rounded-[10px] bg-terracotta px-4 py-2 font-display text-xs font-semibold text-white transition-colors hover:bg-terracotta-hover"
          >
            Lihat Profil
          </Link>
        </div>
      </div>
    </article>
  );
}
