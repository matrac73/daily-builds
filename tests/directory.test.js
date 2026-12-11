import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  DEFAULT_MEMBERS,
  addMember,
  findMember,
  removeMember,
  sanitizeMembers,
} from '../src/core/directory.js';
import { isValidZone } from '../src/core/timezone.js';

const TEAM = [
  { name: 'fred', zone: 'America/Chicago' },
  { name: 'Nisha', zone: 'Asia/Kolkata' },
];

test('the default team only uses valid zones and unique names', () => {
  assert.ok(DEFAULT_MEMBERS.every((member) => isValidZone(member.zone)));
  assert.deepEqual(sanitizeMembers(DEFAULT_MEMBERS), [...DEFAULT_MEMBERS]);
});

test('findMember ignores case and a leading @', () => {
  assert.equal(findMember(TEAM, '@NISHA'), TEAM[1]);
  assert.equal(findMember(TEAM, 'fred'), TEAM[0]);
  assert.equal(findMember(TEAM, 'ming'), null);
});

test('addMember appends without mutating the original list', () => {
  const result = addMember(TEAM, { name: ' @ming ', zone: ' Asia/Shanghai ' });
  assert.equal(result.ok, true);
  assert.deepEqual(result.members.at(-1), { name: 'ming', zone: 'Asia/Shanghai' });
  assert.equal(TEAM.length, 2);
});

test('addMember rejects duplicates, bad names and unknown zones', () => {
  assert.match(addMember(TEAM, { name: 'FRED', zone: 'UTC' }).error, /already/);
  assert.match(addMember(TEAM, { name: 'two words', zone: 'UTC' }).error, /Names use/);
  assert.match(addMember(TEAM, { name: '', zone: 'UTC' }).error, /Names use/);
  assert.match(addMember(TEAM, { name: 'ming', zone: 'Nowhere/City' }).error, /IANA/);
  assert.match(addMember(TEAM, { name: 'ming', zone: '' }).error, /IANA/);
});

test('removeMember drops only the matching member', () => {
  assert.deepEqual(removeMember(TEAM, '@Fred'), [TEAM[1]]);
  assert.deepEqual(removeMember(TEAM, 'ghost'), TEAM);
});

test('sanitizeMembers filters untrusted data', () => {
  assert.equal(sanitizeMembers('nope'), null);
  assert.equal(sanitizeMembers(null), null);
  assert.deepEqual(
    sanitizeMembers([
      { name: 'ana', zone: 'Europe/Lisbon' },
      { name: 'ana', zone: 'Europe/Paris' },
      { name: 'bad zone', zone: 'Europe/Paris' },
      { name: 'bob', zone: 'Not/AZone' },
      null,
      42,
    ]),
    [{ name: 'ana', zone: 'Europe/Lisbon' }],
  );
});
