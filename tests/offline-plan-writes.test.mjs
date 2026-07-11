import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const root = process.cwd();

function readText(path) {
  return readFileSync(join(root, path), 'utf8');
}

describe('offline plan writes', () => {
  it('provides non-blocking plan write helpers backed by Firestore', () => {
    const plans = readText('src/lib/firebase/plans.ts');

    assert.match(plans, /setDoc/);
    assert.match(plans, /export function queueCreatePlan/);
    assert.match(plans, /export function queueUpdatePlan/);
    assert.match(plans, /upsertCachedPlan/);
    assert.match(plans, /reportQueuedPlanWrite/);
    assert.match(plans, /\.catch\(\(error\) =>/);
    assert.match(plans, /rollbackOptimisticPlans\(tripId, previousPlans, optimisticPlans\)/);
    assert.match(plans, /reportQueuedPlanWrite\(error\)/);
    assert.match(plans, /return planRef\.id/);
  });

  it('uses queued writes in plan create and edit pages', () => {
    const createPage = readText('src/scripts/pages/plan-create.ts');
    const editPage = readText('src/scripts/pages/plan-edit.ts');
    const aiPromptPage = readText('src/scripts/pages/trip-ai-prompt.ts');
    const suggestionsPage = readText('src/scripts/pages/trip-plan-suggestions.ts');

    assert.match(createPage, /queueCreatePlan/);
    assert.match(editPage, /queueUpdatePlan/);
    assert.match(aiPromptPage, /queueCreatePlan/);
    assert.match(suggestionsPage, /queueCreatePlan/);
    assert.doesNotMatch(createPage, /await createPlan/);
    assert.doesNotMatch(editPage, /await updatePlan/);
    assert.doesNotMatch(aiPromptPage, /await createPlan/);
    assert.doesNotMatch(suggestionsPage, /await createPlan/);
    assert.match(createPage, /const planId = queueCreatePlan\(tripId, planInput\)/);
    assert.match(aiPromptPage, /queueCreatePlan\(tripId, toPlanInput\(candidate\)\)/);
    assert.match(suggestionsPage, /queueCreatePlan\(tripId, toPlanInputFromAiSuggestion\(suggestion\.plan\)\)/);
    assert.match(createPage, /window\.location\.href = getAppUrl\(locale, 'plan', \{ trip: tripId, plan: planId \}\)/);
    assert.match(editPage, /window\.location\.href = getAppUrl\(locale, 'plan', \{ trip: tripId, plan: planId \}\)/);
  });

  it('documents queued offline plan writes', () => {
    const docs = readText('docs/pwa-offline.md');

    assert.match(docs, /Escrituras offline/);
    assert.match(docs, /queueCreatePlan/);
    assert.match(docs, /queueUpdatePlan/);
    assert.match(docs, /trip-ai-prompt/);
    assert.match(docs, /cola local de Firestore/);
  });
});
