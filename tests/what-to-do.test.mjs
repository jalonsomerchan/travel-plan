import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const root = process.cwd();

function readText(path) {
  return readFileSync(join(root, path), 'utf8');
}

function readJson(path) {
  return JSON.parse(readText(path));
}

describe('what to do view', () => {
  it('adds default and localized routes with a modular page implementation', () => {
    [
      'src/pages/app/what-to-do/index.astro',
      'src/pages/[locale]/app/what-to-do/index.astro',
      'src/components/pages/WhatToDoPage.astro',
      'src/scripts/pages/what-to-do.ts',
      'src/scripts/pages/what-to-do-render.ts',
      'src/scripts/pages/what-to-do-card.ts',
      'src/lib/app/what-to-do.ts',
    ].forEach((path) => {
      assert.equal(existsSync(join(root, path)), true, `${path} should exist`);
    });
  });

  it('registers the base-aware route in the upper navigation', () => {
    const routes = readText('src/lib/app/routes.ts');
    const header = readText('src/components/Header.astro');
    const sectionNav = readText('src/components/app/DashboardSectionNav.astro');

    assert.match(routes, /'what-to-do': 'app\/what-to-do'/);
    assert.match(header, /getLocalizedPath\('\/app\/what-to-do\/'/);
    assert.match(header, /appNav\.whatToDo/);
    assert.match(sectionNav, /appNav\.whatToDo/);
    assert.doesNotMatch(header, /href="\/app\/what-to-do/);
  });

  it('keeps the feature translations aligned and registered', () => {
    const es = readJson('src/i18n/feature-translations/what-to-do/es.json');
    const en = readJson('src/i18n/feature-translations/what-to-do/en.json');
    const ui = readText('src/i18n/ui.ts');

    assert.deepEqual(Object.keys(en).sort(), Object.keys(es).sort());
    assert.equal(es['appNav.whatToDo'], '¿Qué hacer?');
    assert.equal(en['appNav.whatToDo'], 'What to do?');
    assert.match(ui, /feature-translations\/what-to-do\/es\.json/);
    assert.match(ui, /feature-translations\/what-to-do\/en\.json/);
  });

  it('selects no more than five located pending or proposed plans by distance', () => {
    const helper = readText('src/lib/app/what-to-do.ts');
    const aggregate = readText('src/lib/app/global-today.ts');
    const pageScript = readText('src/scripts/pages/what-to-do.ts');

    assert.match(helper, /nearbyPlanLimit = 5/);
    assert.match(helper, /getTodayItems/);
    assert.match(helper, /typeof item\.distanceKm === 'number'/);
    assert.match(helper, /slice\(0, nearbyPlanLimit\)/);
    assert.match(aggregate, /\['pending', 'proposed'\]/);
    assert.match(pageScript, /navigator\.geolocation\.getCurrentPosition/);
    assert.match(pageScript, /locationButton\?\.addEventListener\('click', requestLocation\)/);
  });

  it('shows the plan context, details, markers, links and actions safely', () => {
    const renderer = readText('src/scripts/pages/what-to-do-card.ts');

    [
      'whatToDo.card.tripDates',
      'whatToDo.card.tripLocation',
      'whatToDo.card.description',
      'whatToDo.card.category',
      'whatToDo.card.moment',
      'whatToDo.card.location',
      'whatToDo.card.distance',
      'whatToDo.card.markers',
      'whatToDo.card.links',
      'whatToDo.card.guide',
    ].forEach((key) => assert.match(renderer, new RegExp(key.replaceAll('.', '\\.'))));

    assert.match(renderer, /getPlanFlagsHtml/);
    assert.match(renderer, /isSafeExternalPlanUrl/);
    assert.match(renderer, /rel="noopener noreferrer"/);
    assert.match(renderer, /getGoogleMapsDirectionsUrl/);
  });
});
