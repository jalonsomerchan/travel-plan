import type { Locale } from '../../config/site';
import { escapeHtml } from '../../lib/app/dom';
import { formatDateRange } from '../../lib/app/format';
import type { TripRecord } from '../../lib/app/models';
import { getAppUrl } from '../../lib/app/routes';
import { getPageTranslator, getTripStatusLabel, getTripStatusTone } from './shared';

export function renderDashboardTripCard(locale: Locale, trip: TripRecord, parentTripName?: string) {
  const t = getPageTranslator(locale);
  const statusLabel = getTripStatusLabel(locale, trip.status);
  const statusTooltip = t('dashboard.tripCard.statusTooltip').replace('{status}', statusLabel);
  const miniTripTooltip = parentTripName
    ? t('dashboard.tripCard.miniTripTooltip').replace('{trip}', parentTripName)
    : '';

  return `
    <a class="app-card-shell ${parentTripName ? 'ml-5 border-l-4 border-l-[var(--color-primary-soft)] pl-4 sm:ml-8' : ''}" data-list-card href="${getAppUrl(locale, 'trip', { trip: trip.id })}"${miniTripTooltip ? ` title="${escapeHtml(miniTripTooltip)}"` : ''}>
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 class="text-xl font-bold text-[var(--color-text)]">${escapeHtml(trip.name)}</h3>
          <p class="mt-2 text-sm text-[var(--color-text-soft)]" data-list-detail>${escapeHtml(trip.location)}</p>
        </div>
        <span aria-label="${escapeHtml(statusTooltip)}" class="status-pill" data-list-detail data-tone="${getTripStatusTone(trip.status)}" title="${escapeHtml(statusTooltip)}">${escapeHtml(statusLabel)}</span>
      </div>
      <p class="mt-4 text-sm text-[var(--color-text-muted)]" data-list-detail>${escapeHtml(formatDateRange(trip.startDate, trip.endDate, locale))}</p>
    </a>
  `;
}
