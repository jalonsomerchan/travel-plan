import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const root = process.cwd();

function readText(path) {
  return readFileSync(join(root, path), 'utf8');
}

function assertOrdered(source, values) {
  let previousIndex = -1;

  values.forEach((value) => {
    const index = source.indexOf(value);

    assert.ok(index > previousIndex, `${value} should keep its navigation position`);
    previousIndex = index;
  });
}

describe('shared navigation architecture', () => {
  it('uses one ordered inventory in header, footer and mobile navigation', () => {
    const navigation = readText('src/data/app-navigation.ts');
    const header = readText('src/components/Header.astro');
    const footer = readText('src/components/Footer.astro');
    const mobile = readText('src/components/app/MobileAppNav.astro');

    assertOrdered(navigation, [
      "key: 'trips'",
      "key: 'today'",
      "key: 'what-to-do'",
      "key: 'calendar'",
      "key: 'checklists'",
    ]);
    [header, footer, mobile].forEach((source) => {
      assert.match(source, /getPrimaryAppNavigation/);
    });
    assert.equal(existsSync(join(root, 'src/components/app/DashboardSectionNav.astro')), false);
  });

  it('keeps trip sections persistent and separate from trip actions', () => {
    const shell = readText('src/components/app/AppShell.astro');
    const navigation = readText('src/components/app/TripSectionNav.astro');
    const actions = readText('src/components/app/TripActionsMenu.astro');
    const sectionNavigation = readText('src/components/app/AppSectionNav.astro');

    assert.match(shell, /tripContext && <TripSectionNav/);
    assert.match(shell, /data-trip-query-param/);
    assertOrdered(navigation, [
      'trip-plans-link',
      'trip-calendar-link',
      'trip-map-link',
      'trip-pois-link',
      'trip-freetour-link',
      'trip-weather-link',
      'trip-accommodation-link',
      'trip-checklist-link',
      'trip-luggage-link',
    ]);
    ['trip-weather-action-link', 'trip-pois-action-link', "id: 'trip-accommodation-link'"].forEach((duplicate) => {
      assert.doesNotMatch(actions, new RegExp(duplicate));
    });
    assert.doesNotMatch(navigation, /href: fallbackHref/);
    assert.match(navigation, /tripQueryParam: 'trip'/);
    assert.match(sectionNavigation, /MutationObserver/);
  });

  it('renders predictable back links and accessible breadcrumbs', () => {
    const backLink = readText('src/components/app/AppBackButton.astro');
    const breadcrumbs = readText('src/components/app/Breadcrumbs.astro');
    const actionsMenu = readText('src/components/app/AppActionsMenu.astro');
    const shell = readText('src/components/app/AppShell.astro');

    assert.match(backLink, /<a \{\.\.\.attrs\}/);
    assert.match(backLink, /href=\{fallbackHref\}/);
    assert.match(backLink, /data-app-back-label/);
    assert.match(shell, /t\('nav\.breadcrumbs'\)/);
    assert.match(breadcrumbs, /aria-current=\{index === items\.length - 1/);
    assert.doesNotMatch(breadcrumbs, /href=\{item\.href \?\? '#'/);
    assert.doesNotMatch(actionsMenu, /querySelector<HTMLElement>/);
  });

  it('preserves the current route and query when switching language', () => {
    const header = readText('src/components/Header.astro');
    const i18n = readText('src/i18n/ui.ts');

    assert.match(header, /getLocalizedCurrentPath\(Astro\.url\.pathname, alternateLocale\)/);
    assert.match(header, /getPublicPagePath\(alternateLocale, currentPublicPage\.id\)/);
    assert.match(header, /Astro\.url\.search/);
    assert.match(i18n, /stripBasePath\(pathname\)/);
  });

  it('keeps session redirects inside the configured base path', () => {
    const shared = readText('src/scripts/pages/shared.ts');
    const pageScripts = readdirSync(join(root, 'src/scripts/pages'))
      .filter((file) => file.endsWith('.ts') && file !== 'shared.ts')
      .map((file) => readText(`src/scripts/pages/${file}`))
      .join('\n');

    assert.match(shared, /export function redirectHome/);
    assert.match(shared, /locale === defaultLocale/);
    assert.match(shared, /withBasePath\(`\/\$\{locale\}\/`\)/);
    assert.doesNotMatch(pageScripts, /window\.location\.href = locale === ['"]es['"]/);
  });
});
