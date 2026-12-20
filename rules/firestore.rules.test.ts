import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { arrayUnion, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-grocery-bot',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
afterAll(() => env.cleanup());

const household = { name: 'Sigman', members: ['gabe'], memberNames: { gabe: 'Gabe' }, weeklyBudget: 200, weekStartDay: 0, stores: [], createdBy: 'gabe' };

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'households/h1'), household);
    await setDoc(doc(ctx.firestore(), 'households/h1/items/i1'), { name: 'Milk' });
    await setDoc(doc(ctx.firestore(), 'invites/GOODCODE12'), { householdId: 'h1', createdBy: 'gabe' });
    await setDoc(doc(ctx.firestore(), 'households/h2'), { ...household, members: ['other'], createdBy: 'other' });
    await setDoc(doc(ctx.firestore(), 'invites/OTHERCODE1'), { householdId: 'h2', createdBy: 'other' });
  });
});

describe('R31 members only', () => {
  it('members read and write household data', async () => {
    const db = env.authenticatedContext('gabe').firestore();
    await assertSucceeds(getDoc(doc(db, 'households/h1')));
    await assertSucceeds(getDoc(doc(db, 'households/h1/items/i1')));
    await assertSucceeds(setDoc(doc(db, 'households/h1/items/i2'), { name: 'Eggs' }));
    await assertSucceeds(updateDoc(doc(db, 'households/h1'), { weeklyBudget: 180 }));
  });
  it('strangers and signed-out users cannot', async () => {
    const db = env.authenticatedContext('stranger').firestore();
    await assertFails(getDoc(doc(db, 'households/h1')));
    await assertFails(getDoc(doc(db, 'households/h1/items/i1')));
    await assertFails(setDoc(doc(db, 'households/h1/items/i3'), { name: 'x' }));
    const anon = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anon, 'households/h1')));
    await assertFails(getDoc(doc(anon, 'invites/GOODCODE12')));
  });
  it('users only see their own profile', async () => {
    const db = env.authenticatedContext('gabe').firestore();
    await assertSucceeds(setDoc(doc(db, 'users/gabe'), { householdId: 'h1' }));
    await assertFails(getDoc(doc(db, 'users/wife')));
  });
});

describe('R30 create and join', () => {
  it('creates a household only with yourself as the member', async () => {
    const db = env.authenticatedContext('new').firestore();
    await assertSucceeds(setDoc(doc(db, 'households/h3'), { ...household, members: ['new'], createdBy: 'new' }));
    await assertFails(setDoc(doc(db, 'households/h4'), { ...household, members: ['new', 'gabe'], createdBy: 'new' }));
  });
  it('joins with a valid invite code', async () => {
    const db = env.authenticatedContext('wife').firestore();
    await assertSucceeds(getDoc(doc(db, 'invites/GOODCODE12')));
    await assertSucceeds(updateDoc(doc(db, 'households/h1'), { members: arrayUnion('wife'), 'memberNames.wife': 'Wife', joinCode: 'GOODCODE12' }));
    await assertSucceeds(getDoc(doc(db, 'households/h1/items/i1')));
  });
  it('cannot join without a code, with a wrong code, or change other fields', async () => {
    const db = env.authenticatedContext('wife').firestore();
    await assertFails(updateDoc(doc(db, 'households/h1'), { members: arrayUnion('wife') }));
    await assertFails(updateDoc(doc(db, 'households/h1'), { members: arrayUnion('wife'), joinCode: 'NOPE000000' }));
    await assertFails(updateDoc(doc(db, 'households/h1'), { members: arrayUnion('wife'), joinCode: 'OTHERCODE1' }));
    await assertFails(updateDoc(doc(db, 'households/h1'), { members: arrayUnion('wife'), joinCode: 'GOODCODE12', weeklyBudget: 1 }));
  });
  it('cannot add someone else', async () => {
    const db = env.authenticatedContext('wife').firestore();
    await assertFails(updateDoc(doc(db, 'households/h1'), { members: arrayUnion('evil'), joinCode: 'GOODCODE12' }));
  });
  it('members cannot remove themselves by accident or change the creator', async () => {
    const db = env.authenticatedContext('gabe').firestore();
    await assertFails(updateDoc(doc(db, 'households/h1'), { createdBy: 'x' }));
    await assertFails(updateDoc(doc(db, 'households/h1'), { members: [] }));
  });
  it('only members create invites for their household', async () => {
    await assertSucceeds(setDoc(doc(env.authenticatedContext('gabe').firestore(), 'invites/NEWCODE123'), { householdId: 'h1', createdBy: 'gabe' }));
    await assertFails(setDoc(doc(env.authenticatedContext('stranger').firestore(), 'invites/BADCODE123'), { householdId: 'h1', createdBy: 'stranger' }));
  });
});
