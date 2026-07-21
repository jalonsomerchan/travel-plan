import type { Locale } from '../config/site';
import { getLocalizedPath, useTranslations } from '../i18n/ui';
import { stripBasePath } from '../utils/paths';

export const primaryAppNavigation = [
  {
    key: 'trips',
    labelKey: 'appNav.trips',
    path: '/app/',
    icon: 'M3 7.5h18M5.5 7.5l1.3-3h10.4l1.3 3M5 7.5v11h14v-11M9 12h6',
  },
  {
    key: 'today',
    labelKey: 'appNav.today',
    path: '/app/today/',
    icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4l2.75 1.75',
  },
  {
    key: 'what-to-do',
    labelKey: 'appNav.whatToDo',
    path: '/app/what-to-do/',
    icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4m0 4h.01M8.5 9.5a3.5 3.5 0 1 1 6.1 2.35c-.8.9-1.85 1.35-2.6 2.15',
  },
  {
    key: 'calendar',
    labelKey: 'appNav.calendar',
    path: '/app/calendar/all/',
    icon: 'M5 4.5h14a2 2 0 0 1 2 2V20H3V6.5a2 2 0 0 1 2-2ZM3 9h18M8 2v5M16 2v5',
  },
  {
    key: 'checklists',
    labelKey: 'appNav.checklists',
    path: '/app/checklists/',
    icon: 'm4 7 2 2 3-4M11 7h9M4 13l2 2 3-4M11 13h9M4 19l2 2 3-4M11 19h9',
  },
] as const;

export type PrimaryAppNavigationKey = (typeof primaryAppNavigation)[number]['key'];

function normalizePath(path: string) {
  return stripBasePath(path).replace(/\/$/, '') || '/';
}

export function getPrimaryAppNavigation(locale: Locale) {
  const t = useTranslations(locale);

  return primaryAppNavigation.map((item) => ({
    ...item,
    href: getLocalizedPath(item.path, locale),
    label: t(item.labelKey),
  }));
}

export function getActivePrimaryAppNavigation(
  pathname: string,
  locale: Locale,
): PrimaryAppNavigationKey | undefined {
  const currentPath = normalizePath(pathname);
  const items = getPrimaryAppNavigation(locale);
  const specificItem = items
    .filter((item) => item.key !== 'trips')
    .find((item) => {
      const itemPath = normalizePath(item.href);

      return currentPath === itemPath || currentPath.startsWith(`${itemPath}/`);
    });

  if (specificItem) {
    return specificItem.key;
  }

  const tripsPath = normalizePath(items[0].href);

  return currentPath === tripsPath || currentPath.startsWith(`${tripsPath}/`)
    ? 'trips'
    : undefined;
}
