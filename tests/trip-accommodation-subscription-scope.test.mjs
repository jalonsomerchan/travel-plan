import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const root = process.cwd();

function readText(path) {
  return readFileSync(join(root, path), 'utf8');
}

describe('trip accommodation Firebase reads', () => {
  it('uses a cached one-shot trip read instead of a live trip listener', () => {
    const accommodation = readText('src/scripts/pages/trip-accommodation.ts');

    assert.match(accommodation, /getTripOnce/);
    assert.match(accommodation, /syncAccommodationForm/);
    assert.match(accommodation, /currentTrip = null/);
    assert.doesNotMatch(accommodation, /createSubscriptionScope/);
    assert.doesNotMatch(accommodation, /subscribeTrip/);
  });

  it('keeps accommodation access details editable and persisted across every trip reader', () => {
    const fields = readText('src/components/app/AccommodationFormFields.astro');
    const accommodation = readText('src/lib/app/accommodation.ts');
    const editPage = readText('src/scripts/pages/trip-edit.ts');
    const model = readText('src/lib/app/models.ts');
    const page = readText('src/scripts/pages/trip-accommodation.ts');
    const tripReaders = [
      readText('src/lib/firebase/trip-reads.ts'),
      readText('src/lib/firebase/trip-rest.ts'),
      readText('src/lib/firebase/trips.ts'),
    ];

    assert.match(fields, /name="accommodationAccessDetails"/);
    assert.match(accommodation, /data\.get\('accommodationAccessDetails'\)/);
    assert.match(editPage, /trip\.accommodation\?\.accessDetails/);
    assert.match(model, /accessDetails\?: string/);
    assert.match(page, /trip\.accommodation\.accessDetails/);
    tripReaders.forEach((reader) => assert.match(reader, /accessDetails/));
  });

  it('keeps the accommodation map larger, accessible and location aware', () => {
    const page = readText('src/scripts/pages/trip-accommodation.ts');
    const styles = readText('src/styles/global.css');

    assert.match(page, /accommodation-map-canvas/);
    assert.match(page, /accommodation\.mapLabel/);
    assert.match(page, /addCurrentLocationControl\(map, t/);
    assert.match(page, /zoomInTitle: t\('map\.zoom\.in'\)/);
    assert.match(styles, /\.accommodation-map-canvas\s*\{\s*min-height: clamp\(20rem, 48vh, 30rem\)/);
    assert.match(styles, /\.accommodation-map-canvas \.leaflet-control-zoom a/);
  });
});
