import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const root = process.cwd();

function readJson(path) {
  return JSON.parse(readFileSync(join(root, path), 'utf8'));
}

function readText(path) {
  return readFileSync(join(root, path), 'utf8');
}

describe('trip location coordinate saving', () => {
  it('keeps a shared validation helper for trip location coordinates', () => {
    const helper = readText('src/lib/app/trip-location.ts');
    const coordinates = readText('src/lib/app/coordinates.ts');

    assert.match(helper, /getTripLocationValidationKey/);
    assert.match(helper, /getTripLocationInputFromForm/);
    assert.match(helper, /hasTripLocationCoordinates/);
    assert.match(helper, /toCoordinateNumber/);
    assert.match(helper, /hasLocationCoordinates/);
    assert.match(coordinates, /toCoordinateNumber/);
    assert.match(helper, /trip\.form\.locationSelectionRequired/);
    assert.match(helper, /trip\.form\.locationInvalidCoordinates/);
  });

  it('renders the trip location picker as a required mapped field', () => {
    const source = readText('src/components/app/TripFormFields.astro');
    const picker = readText('src/components/app/LocationPickerFields.astro');
    const pickerScript = readText('src/scripts/pages/plan-location-picker.ts');

    assert.match(source, /LocationPickerFields/);
    assert.match(source, /nameFieldName="location"/);
    assert.match(source, /latFieldName="locationLat"/);
    assert.match(source, /lngFieldName="locationLng"/);
    assert.match(source, /queryFieldName="locationQuery"/);
    assert.match(source, /required/);
    assert.match(source, /emptySelectionKey="trip\.form\.locationNoneSelected"/);
    assert.match(picker, /location-picker__workspace/);
    assert.match(picker, /data-location-selected-summary/);
    assert.match(picker, /plan\.location\.mapHint/);
    assert.match(pickerScript, /runReverseSearch/);
    assert.match(pickerScript, /escapeHtml/);
  });

  it('blocks create and edit when the trip location text has no coordinates', () => {
    ['src/scripts/pages/trip-create.ts', 'src/scripts/pages/trip-edit.ts'].forEach((path) => {
      const source = readText(path);

      assert.match(source, /getTripLocationValidationKey/);
      assert.match(source, /setMessage\(message, t\(locationValidationKey\), 'danger'\)/);
      assert.match(source, /getTripLocationInputFromForm\(form\)/);
      assert.match(source, /locationLat: tripLocation\.locationLat/);
      assert.match(source, /locationLng: tripLocation\.locationLng/);
    });
  });

  it('clears stale optional trip coordinates on update', () => {
    const source = readText('src/lib/firebase/trips.ts');

    assert.match(source, /deleteField/);
    assert.match(source, /getTripUpdateData/);
    assert.match(source, /data\.locationLat = deleteField\(\)/);
    assert.match(source, /data\.locationLng = deleteField\(\)/);
  });

  it('uses the trip location as map centering fallback without creating a marker', () => {
    const source = readText('src/scripts/pages/trip-map.ts');

    assert.match(source, /addTripLocationFallback/);
    assert.match(source, /!hasTripLocationCoordinates\(trip\)/);
    assert.match(source, /bounds\.extend\(L\.latLng\(trip\.locationLat, trip\.locationLng\)\)/);
    assert.match(source, /addTripLocationFallback\(currentTrip, bounds\)/);
  });

  it('keeps trip location validation messages translated', () => {
    const es = readJson('src/i18n/translations/es.json');
    const en = readJson('src/i18n/translations/en.json');

    assert.equal(typeof es['trip.form.locationHelper'], 'string');
    assert.equal(typeof es['trip.form.locationClear'], 'string');
    assert.equal(typeof es['trip.form.locationSelectionRequired'], 'string');
    assert.equal(typeof es['trip.form.locationInvalidCoordinates'], 'string');
    assert.equal(typeof es['trip.form.locationNoneSelected'], 'string');
    assert.equal(typeof es['plan.location.mapHint'], 'string');
    assert.equal(typeof es['plan.location.resolving'], 'string');
    assert.equal(typeof en['trip.form.locationHelper'], 'string');
    assert.equal(typeof en['trip.form.locationClear'], 'string');
    assert.equal(typeof en['trip.form.locationSelectionRequired'], 'string');
    assert.equal(typeof en['trip.form.locationInvalidCoordinates'], 'string');
    assert.equal(typeof en['trip.form.locationNoneSelected'], 'string');
    assert.equal(typeof en['plan.location.mapHint'], 'string');
    assert.equal(typeof en['plan.location.resolving'], 'string');
  });
});
