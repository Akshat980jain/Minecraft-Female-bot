import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILDER_SUB_TABS,
  BUILD_SUB_TABS,
  getTabActionLabel,
  resolveStudioTarget,
  STUDIO_SUB_TABS,
  TOP_NAV_ITEMS,
} from './navigation';

test('top navigation exposes exactly 12 square specialty destinations', () => {
  assert.deepEqual(
    TOP_NAV_ITEMS.map((item) => item.label),
    [
      'Home',
      'Villager Gender',
      'Golem Family',
      'Builder Villager',
      'Grand Architect',
      'Village Workforce',
      'Villager Relations',
      'Village Charter & Life',
      'Village World & Weather',
      'Village Watch & Hearth',
      "Builder's Field Kit",
      'Trail & Camp Kit',
    ],
  );
  assert.deepEqual(
    STUDIO_SUB_TABS.map((item) => item.id),
    ['overview', 'inspector', 'uv', 'features', 'code', 'simulator'],
  );
  assert.deepEqual(
    BUILD_SUB_TABS.map((item) => item.id),
    ['features', 'code', 'simulator'],
  );
  assert.deepEqual(
    BUILDER_SUB_TABS.map((item) => item.id),
    ['overview', 'preview', 'simulator', 'roster', 'guide', 'skins', 'code'],
  );
});

test('resolveStudioTarget maps every deep-link target to the right hub and sub-tab', () => {
  assert.deepEqual(resolveStudioTarget('overview'), { topTab: 'overview' });
  assert.deepEqual(resolveStudioTarget('inspector'), {
    topTab: 'studio',
    studioSubTab: 'inspector',
  });
  assert.deepEqual(resolveStudioTarget('uv'), {
    topTab: 'studio',
    studioSubTab: 'uv',
  });
  assert.deepEqual(resolveStudioTarget('features'), {
    topTab: 'studio',
    studioSubTab: 'features',
    buildSubTab: 'features',
  });
  assert.deepEqual(resolveStudioTarget('code'), {
    topTab: 'studio',
    studioSubTab: 'code',
    buildSubTab: 'code',
  });
  assert.deepEqual(resolveStudioTarget('simulator'), {
    topTab: 'studio',
    studioSubTab: 'simulator',
    buildSubTab: 'simulator',
  });
  assert.deepEqual(resolveStudioTarget('golem'), { topTab: 'golem' });
  assert.deepEqual(resolveStudioTarget('builder'), {
    topTab: 'builder',
    builderSubTab: 'overview',
  });
  assert.deepEqual(resolveStudioTarget('architect'), { topTab: 'architect' });
  assert.deepEqual(resolveStudioTarget('workforce'), { topTab: 'workforce' });
  assert.deepEqual(resolveStudioTarget('relations'), { topTab: 'relations' });
  assert.deepEqual(resolveStudioTarget('charter'), { topTab: 'charter' });
  assert.deepEqual(resolveStudioTarget('world'), { topTab: 'world' });
  assert.deepEqual(resolveStudioTarget('watch'), { topTab: 'watch' });
  assert.deepEqual(resolveStudioTarget('builderkit'), { topTab: 'builderkit' });
  assert.deepEqual(resolveStudioTarget('trailkit'), { topTab: 'trailkit' });
});

test('getTabActionLabel produces friendly labels with file override', () => {
  assert.equal(getTabActionLabel('code', 'VillagerMixin.java'), 'Open VillagerMixin.java');
  assert.equal(getTabActionLabel('uv'), 'Open UV Converter');
  assert.equal(getTabActionLabel('inspector'), 'Open 3D Inspector');
  assert.equal(getTabActionLabel('simulator'), 'Open Simulator');
  assert.equal(getTabActionLabel('builder'), 'Open Builder Mod');
  assert.equal(getTabActionLabel('architect'), 'Open Grand Architect');
  assert.equal(getTabActionLabel('workforce'), 'Open Village Workforce');
  assert.equal(getTabActionLabel('relations'), 'Open Villager Relations');
  assert.equal(getTabActionLabel('charter'), 'Open Charter Mod');
  assert.equal(getTabActionLabel('world'), 'Open World Mod');
  assert.equal(getTabActionLabel('watch'), 'Open Watch Mod');
  assert.equal(getTabActionLabel('builderkit'), 'Open Field Kit');
  assert.equal(getTabActionLabel('trailkit'), 'Open Trail Kit');
});
