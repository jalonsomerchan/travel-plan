import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const root = process.cwd();
const guideDirectory = join(root, 'src/data/freetours');

function readText(path) {
  return readFileSync(join(root, path), 'utf8');
}

function getLocales() {
  const source = readText('src/config/site.ts');
  const match = source.match(/export\s+const\s+locales\s*=\s*\[([^\]]+)\]/);
  assert.ok(match, 'Configured locales should be readable');
  return [...match[1].matchAll(/['"]([^'"]+)['"]/g)].map(([, locale]) => locale);
}

function assertLocalizedText(value, locales, label) {
  assert.equal(typeof value, 'object', `${label} should be localized`);
  locales.forEach((locale) => {
    assert.equal(typeof value[locale], 'string', `${label}.${locale} should be a string`);
    assert.ok(value[locale].trim(), `${label}.${locale} should not be empty`);
  });
}

describe('freetours', () => {
  it('keeps every JSON complete, localized and ordered', () => {
    const locales = getLocales();
    const files = readdirSync(guideDirectory).filter((file) => file.endsWith('.json'));
    assert.ok(files.length > 0, 'At least one freetour should exist');

    const guideIds = new Set();
    files.forEach((file) => {
      const guide = JSON.parse(readFileSync(join(guideDirectory, file), 'utf8'));
      assert.match(guide.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      assert.equal(guideIds.has(guide.id), false, `Duplicate guide id: ${guide.id}`);
      guideIds.add(guide.id);
      assert.ok(
        Number.isInteger(guide.version) && guide.version >= 1,
        `${file}.version should be a positive integer`
      );
      assert.match(guide.countryCode, /^[A-Z]{2}$/);
      assertLocalizedText(guide.city, locales, `${file}.city`);
      assertLocalizedText(guide.title, locales, `${file}.title`);
      assertLocalizedText(guide.summary, locales, `${file}.summary`);
      assertLocalizedText(guide.introduction, locales, `${file}.introduction`);
      locales.forEach((locale) => {
        const wordCount = guide.introduction[locale].trim().split(/\s+/).length;
        assert.ok(
          wordCount >= 450,
          `${file}.introduction.${locale} should contain at least 450 words`
        );
        assert.ok(
          wordCount <= 650,
          `${file}.introduction.${locale} should contain no more than 650 words`
        );
      });
      assert.ok(Number.isFinite(guide.center?.latitude));
      assert.ok(Number.isFinite(guide.center?.longitude));
      assert.ok(Array.isArray(guide.sources) && guide.sources.length > 0);
      assert.ok(Array.isArray(guide.places) && guide.places.length >= 2);

      const placeIds = new Set();
      guide.places.forEach((place, index) => {
        assert.equal(place.order, index + 1, `${file} places should use consecutive route order`);
        assert.match(place.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
        assert.equal(placeIds.has(place.id), false, `Duplicate place id: ${place.id}`);
        placeIds.add(place.id);
        assertLocalizedText(place.title, locales, `${file}.${place.id}.title`);
        assertLocalizedText(place.description, locales, `${file}.${place.id}.description`);
        assertLocalizedText(place.audioGuide, locales, `${file}.${place.id}.audioGuide`);
        locales.forEach((locale) => {
          const wordCount = place.audioGuide[locale].trim().split(/\s+/).length;
          assert.ok(
            wordCount >= 300,
            `${file}.${place.id}.audioGuide.${locale} should contain at least 300 words`
          );
          assert.ok(
            wordCount <= 450,
            `${file}.${place.id}.audioGuide.${locale} should contain no more than 450 words`
          );
        });
        assert.ok(place.coordinates.latitude >= -90 && place.coordinates.latitude <= 90);
        assert.ok(place.coordinates.longitude >= -180 && place.coordinates.longitude <= 180);
      });
    });
  });

  it('connects multiple assignment, persistence, navigation, map and audio playback', () => {
    const models = readText('src/lib/app/models.ts');
    const assignment = readText('src/lib/app/trip-freetours.ts');
    const trips = readText('src/lib/firebase/trips.ts');
    const reads = readText('src/lib/firebase/trip-reads.ts');
    const form = readText('src/components/app/FreetourFormFields.astro');
    const create = readText('src/scripts/pages/trip-create.ts');
    const routes = readText('src/lib/app/routes.ts');
    const navigation = readText('src/components/app/TripSectionNav.astro');
    const page = readText('src/components/pages/TripFreetourPage.astro');
    const script = readText('src/scripts/pages/trip-freetour.ts');
    const placeRenderer = readText('src/scripts/pages/freetour-place-render.ts');
    const playerRenderer = readText('src/scripts/pages/freetour-player-render.ts');
    const player = readText('src/scripts/pages/freetour-speech-player.ts');
    const playerStyles = readText('src/styles/freetour-player.css');
    const map = readText('src/scripts/maps/freetour.ts');
    const introductionDetailsTag =
      page.match(/<details[^>]*data-freetour-introduction-details[^>]*>/)?.[0] ?? '';

    assert.match(models, /freetourIds: string\[\]/);
    assert.match(assignment, /normalizeFreetourIds/);
    assert.match(assignment, /data\.freetourId/);
    assert.match(assignment, /data\.officialAudioGuideId/);
    assert.match(trips, /freetourIds/);
    assert.match(reads, /getTripFreetourIds/);
    assert.match(form, /name="freetourIds"/);
    assert.match(form, /type="checkbox"/);
    assert.match(create, /getFreetourIdsFromFormData/);
    assert.match(routes, /trip-freetour/);
    assert.match(navigation, /trip-freetour-link/);
    assert.match(page, /data-freetour-map/);
    assert.match(page, /data-freetour-places/);
    assert.match(page, /data-freetour-switcher/);
    assert.match(page, /data-freetour-introduction/);
    assert.match(page, /data-freetour-introduction-player/);
    assert.ok(introductionDetailsTag, 'The introduction should use a details disclosure');
    assert.doesNotMatch(introductionDetailsTag, /\sopen(?:\s|>)/);
    assert.match(script, /trip\.freetourIds/);
    assert.match(script, /assignedFreetours/);
    assert.match(map, /L\.polyline/);
    assert.match(map, /focusPlace/);
    assert.match(script, /mountFreetourSpeechPlayers/);
    assert.match(script, /freetour\.introduction/);
    assert.match(script, /tracks: \[introductionTrack, \.\.\.freetour\.places\]/);
    assert.match(placeRenderer, /data-freetour-view-map/);
    assert.match(placeRenderer, /getGoogleMapsDirectionsUrl/);
    assert.match(placeRenderer, /renderFreetourPlayer/);
    assert.match(playerRenderer, /data-freetour-player-audio/);
    assert.match(playerRenderer, /preload="metadata"/);
    assert.match(playerRenderer, /data-freetour-player-toggle/);
    assert.match(playerRenderer, /data-freetour-player-progress/);
    assert.match(playerRenderer, /data-freetour-player-speed/);
    assert.match(playerRenderer, /data-freetour-player-skip/);
    assert.match(playerRenderer, /data-freetour-player-percent/);
    assert.match(playerRenderer, /data-freetour-player-remaining/);
    assert.match(playerRenderer, /data-freetour-player-retry/);
    assert.doesNotMatch(placeRenderer, /data-freetour-stop/);
    assert.match(player, /HTMLAudioElement/);
    assert.match(player, /audio\.play\(\)/);
    assert.match(player, /audio\.pause\(\)/);
    assert.match(player, /audio\.playbackRate/);
    assert.match(player, /audio\.currentTime/);
    assert.match(player, /loadedmetadata/);
    assert.match(player, /timeupdate/);
    assert.match(player, /ended/);
    assert.match(player, /pauseOthers/);
    assert.match(player, /playbackRates/);
    assert.match(player, /retryAudio/);
    assert.doesNotMatch(player, /speechSynthesis/);
    assert.match(playerStyles, /data-state='playing'/);
    assert.match(playerStyles, /data-state='finished'/);
    assert.match(playerStyles, /data-state='error'/);
    assert.match(playerStyles, /prefers-reduced-motion/);
  });
});
