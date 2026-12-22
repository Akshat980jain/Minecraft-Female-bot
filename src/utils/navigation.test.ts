import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILD_SUB_TABS,
  getTabActionLabel,
  resolveStudioTarget,
  STUDIO_SUB_TABS,
  TOP_NAV_ITEMS,
} from './navigation';

test('top navigation exposes exactly 4 tabs in order', () => {
  assert.deepEqual(
    TOP_NAV_ITEMS.map((item) => item.label),
    ['Overview', 'Studio', 'Build & Code', 'Golem Mod'],
  );
  assert.deepEqual(
    STUDIO_SUB_TABS.map((item) => item.id),
    ['inspector', 'uv'],
  );
  assert.deepEqual(
    BUILD_SUB_TABS.map((item) => item.id),
    ['features', 'code', 'simulator'],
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
    topTab: 'build',
    buildSubTab: 'features',
  });
  assert.deepEqual(resolveStudioTarget('code'), {
    topTab: 'build',
    buildSubTab: 'code',
  });
  assert.deepEqual(resolveStudioTarget('simulator'), {
    topTab: 'build',
    buildSubTab: 'simulator',
  });
  assert.deepEqual(resolveStudioTarget('golem'), { topTab: 'golem' });
});

test('getTabActionLabel produces friendly labels with file override', () => {
  assert.equal(getTabActionLabel('code', 'VillagerMixin.java'), 'Open VillagerMixin.java');
  assert.equal(getTabActionLabel('uv'), 'Open UV Converter');
  assert.equal(getTabActionLabel('inspector'), 'Open 3D Inspector');
  assert.equal(getTabActionLabel('simulator'), 'Open Simulator');
});
