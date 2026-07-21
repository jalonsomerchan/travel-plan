import type { Locale } from '../../config/site';
import { escapeHtml } from '../../lib/app/dom';
import { formatDistance, formatFriendlyDate, formatPlanMoment } from '../../lib/app/format';
import type { TodayPlanItem } from '../../lib/app/global-today';
import { getGoogleMapsDirectionsUrl } from '../../lib/app/location-links';
import type { PlanRecord } from '../../lib/app/models';
import { getPlanCategoryDotStyle } from '../../lib/app/plan-category-colors';
import { getPlanFlagsHtml } from '../../lib/app/plan-flags';
import { isSafeExternalPlanUrl } from '../../lib/app/plan-links';
import { getPlanLocationLabel } from '../../lib/app/plan-location';
import { getAppUrl } from '../../lib/app/routes';
import {
  getCategoryLabel,
  getPageTranslator,
  getPlanStatusLabel,
  getPlanStatusTone,
} from './shared';

function renderDetail(label: string, value: string, valueHtml = false) {
  return `
    <div class="min-w-0">
      <dt class="text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-text-soft)]">${escapeHtml(label)}</dt>
      <dd class="mt-1 break-words text-sm text-[var(--color-text)]">${valueHtml ? value : escapeHtml(value)}</dd>
    </div>
  `;
}

function renderPlanLinks(locale: Locale, plan: PlanRecord) {
  const t = getPageTranslator(locale);
  const links = plan.links.filter((link) => isSafeExternalPlanUrl(link.url));

  if (!links.length) {
    return '';
  }

  return `
    <div class="mt-5 border-t border-[var(--color-border)] pt-4">
      <h4 class="text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-text-soft)]">${escapeHtml(t('whatToDo.card.links'))}</h4>
      <ul class="mt-3 flex flex-wrap gap-2">
        ${links
          .map(
            (link) =>
              `<li><a class="app-card-link" data-variant="secondary" href="${escapeHtml(link.url)}" rel="noopener noreferrer" target="_blank">${escapeHtml(link.label || link.url)}</a></li>`
          )
          .join('')}
      </ul>
    </div>
  `;
}

export function renderWhatToDoPlanCard(locale: Locale, item: TodayPlanItem, index: number) {
  const t = getPageTranslator(locale);
  const planUrl = getAppUrl(locale, 'plan', { trip: item.trip.id, plan: item.plan.id });
  const tripUrl = getAppUrl(locale, 'trip', { trip: item.trip.id });
  const directionsUrl = getGoogleMapsDirectionsUrl(
    item.plan.locationLat as number,
    item.plan.locationLng as number
  );
  const flags = getPlanFlagsHtml(item.plan, t);
  const category = `
    <span class="inline-flex items-center gap-2">
      <span style="${getPlanCategoryDotStyle(item.plan.category)}" aria-hidden="true"></span>
      <span>${escapeHtml(getCategoryLabel(locale, item.plan.category))}</span>
    </span>
  `;
  const status = `<span class="status-pill" data-tone="${getPlanStatusTone(item.plan.status)}">${escapeHtml(getPlanStatusLabel(locale, item.plan.status))}</span>`;
  const tripDates = `${formatFriendlyDate(item.trip.startDate, locale)} – ${formatFriendlyDate(item.trip.endDate, locale)}`;

  return `
    <li>
      <article class="app-card-shell min-w-0 overflow-hidden">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="flex min-w-0 gap-3">
            <span class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--color-primary-soft)] text-sm font-black text-[var(--color-primary)]" aria-label="${index + 1}">${index + 1}</span>
            <div class="min-w-0">
              <p class="text-xs font-bold uppercase tracking-[0.14em] text-[var(--color-primary)]">${escapeHtml(item.trip.name)}</p>
              <h3 class="mt-1 break-words text-xl font-black leading-tight text-[var(--color-text)]">${escapeHtml(item.plan.name)}</h3>
            </div>
          </div>
          ${status}
        </div>

        <dl class="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          ${renderDetail(t('whatToDo.card.trip'), item.trip.name)}
          ${renderDetail(t('whatToDo.card.tripDates'), tripDates)}
          ${renderDetail(t('whatToDo.card.tripLocation'), item.trip.location)}
          ${renderDetail(t('whatToDo.card.description'), item.plan.description || t('whatToDo.card.noDescription'))}
          ${renderDetail(t('whatToDo.card.category'), category, true)}
          ${renderDetail(t('whatToDo.card.moment'), formatPlanMoment(item.plan, locale) || t('today.card.noDate'))}
          ${renderDetail(t('whatToDo.card.location'), getPlanLocationLabel(item.plan) || t('today.card.noLocation'))}
          ${renderDetail(t('whatToDo.card.distance'), formatDistance(item.distanceKm as number, locale))}
          ${renderDetail(t('whatToDo.card.markers'), flags ? `<span class="inline-flex flex-wrap gap-1">${flags}</span>` : escapeHtml(t('whatToDo.card.noMarkers')), true)}
        </dl>

        ${renderPlanLinks(locale, item.plan)}
        ${
          item.plan.aiGuide
            ? `<details class="mt-5 border-t border-[var(--color-border)] pt-4">
                <summary class="cursor-pointer text-sm font-black text-[var(--color-text)]">${escapeHtml(t('whatToDo.card.guide'))}</summary>
                <p class="mt-3 whitespace-pre-line text-sm leading-relaxed text-[var(--color-text-muted)]">${escapeHtml(item.plan.aiGuide)}</p>
              </details>`
            : ''
        }

        <div class="mt-5 flex flex-wrap gap-2 border-t border-[var(--color-border)] pt-4">
          <a class="app-card-link" data-variant="primary" href="${planUrl}">${escapeHtml(t('whatToDo.card.openPlan'))}</a>
          <a class="app-card-link" data-variant="secondary" href="${escapeHtml(directionsUrl)}" rel="noopener noreferrer" target="_blank">${escapeHtml(t('whatToDo.card.directions'))}</a>
          <a class="app-card-link" data-variant="secondary" href="${tripUrl}">${escapeHtml(t('whatToDo.card.openTrip'))}</a>
        </div>
      </article>
    </li>
  `;
}
