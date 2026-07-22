import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const root = process.cwd();

function readText(path) {
  return readFileSync(join(root, path), 'utf8');
}

describe('trip weather page subscription scope usage', () => {
  it('uses the shared scope for trip weather listeners', () => {
    const source = readText('src/scripts/pages/trip-weather.ts');

    assert.match(source, /createSubscriptionScope/);
    assert.match(source, /const subscriptions = createSubscriptionScope/);
    assert.match(source, /pagehide/);
    assert.match(source, /subscriptions\.clear/);
    assert.match(source, /subscriptions\.add\(\n\s*subscribeTrip\(/);
  });
});

describe('trip weather coordinates', () => {
  it('falls back to the trip coordinates when accommodation coordinates are unavailable', () => {
    const weather = readText('src/lib/app/weather.ts');
    const tripPage = readText('src/scripts/pages/trip.ts');
    const weatherPage = readText('src/scripts/pages/trip-weather.ts');

    assert.match(weather, /getLocationCoordinates\(trip\.accommodation\) \?\? getLocationCoordinates\(trip\)/);
    assert.match(weather, /const missingLocation = !getTripWeatherCoordinates\(trip\)/);

    for (const source of [tripPage, weatherPage]) {
      assert.match(source, /const weatherCoordinates = getTripWeatherCoordinates\(/);
      assert.match(source, /weatherCoordinates\.latitude/);
      assert.match(source, /weatherCoordinates\.longitude/);
    }
  });
});
