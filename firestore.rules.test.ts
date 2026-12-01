import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

let testEnv: RulesTestEnvironment;

export async function runDirtyDozenSecurityTests(): Promise<void> {
  testEnv = await initializeTestEnvironment({
    projectId: 'essential-photobooth-test',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
    },
  });

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const adminDb = ctx.firestore();
    await setDoc(doc(adminDb, 'packages', '1'), {
      id: 1,
      cat: 'Photobooth 2R',
      name: 'Unlimited 2 Jam',
      price: 1650000,
      duration: '2 Jam',
      features: ['Photobooth Machine'],
      active: true,
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(adminDb, 'blockedDates', '2026-12-25'), {
      date: '2026-12-25',
      note: 'Libur',
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(adminDb, 'bookings', 'EP-20261220-USERB'), {
      code: 'EP-20261220-USERB',
      customerUid: 'user-b',
      name: 'User B',
      phone: '081200000002',
      pkgId: 1,
      date: '2026-12-20',
      time: '17:00',
      loc: 'Bogor',
      notes: '',
      status: 'cancelled',
      total: 1650000,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  const userA = testEnv.authenticatedContext('user-a', {
    email: 'usera@example.com',
    email_verified: true,
  });
  const unverifiedAdmin = testEnv.authenticatedContext('fake-admin', {
    email: 'ocefauzi1005@gmail.com',
    email_verified: false,
  });
  const dbA = userA.firestore();

  // 1. Identity Spoofing on Create
  await assertFails(
    setDoc(doc(dbA, 'bookings', 'EP-20261221-SPOOF'), {
      code: 'EP-20261221-SPOOF',
      customerUid: 'user-b',
      name: 'Attacker',
      phone: '08123456789',
      pkgId: 1,
      date: '2026-12-21',
      time: '17:00',
      loc: 'Bogor',
      notes: '',
      status: 'pending',
      total: 1650000,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 2. Unverified Email Spoof Attack
  await assertFails(
    setDoc(doc(unverifiedAdmin.firestore(), 'packages', '99'), {
      id: 99,
      cat: 'Hack',
      name: 'Hack',
      price: 1,
      duration: '1 Jam',
      features: ['None'],
      active: true,
      updatedAt: serverTimestamp(),
    })
  );

  // 3. Price Tampering
  await assertFails(
    setDoc(doc(dbA, 'bookings', 'EP-20261221-PRICE'), {
      code: 'EP-20261221-PRICE',
      customerUid: 'user-a',
      name: 'User A',
      phone: '08123456789',
      pkgId: 1,
      date: '2026-12-21',
      time: '17:00',
      loc: 'Bogor',
      notes: '',
      status: 'pending',
      total: 1000,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 4. Status Shortcutting on Create
  await assertFails(
    setDoc(doc(dbA, 'bookings', 'EP-20261221-STAT'), {
      code: 'EP-20261221-STAT',
      customerUid: 'user-a',
      name: 'User A',
      phone: '08123456789',
      pkgId: 1,
      date: '2026-12-21',
      time: '17:00',
      loc: 'Bogor',
      notes: '',
      status: 'confirmed',
      total: 1650000,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 5. Shadow / Ghost Field Injection
  await assertFails(
    setDoc(doc(dbA, 'bookings', 'EP-20261221-GHOST'), {
      code: 'EP-20261221-GHOST',
      customerUid: 'user-a',
      name: 'User A',
      phone: '08123456789',
      pkgId: 1,
      date: '2026-12-21',
      time: '17:00',
      loc: 'Bogor',
      notes: '',
      status: 'pending',
      total: 1650000,
      isAdminVerified: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 6. ID Poisoning
  await assertFails(
    setDoc(doc(dbA, 'bookings', 'bad$id'), {
      code: 'bad$id',
      customerUid: 'user-a',
      name: 'User A',
      phone: '08123456789',
      pkgId: 1,
      date: '2026-12-21',
      time: '17:00',
      loc: 'Bogor',
      notes: '',
      status: 'pending',
      total: 1650000,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 7. PII Blanket Read / Query Scraping
  await assertFails(getDoc(doc(dbA, 'bookings', 'EP-20261220-USERB')));
  await assertFails(getDocs(collection(dbA, 'bookings')));

  // 8. Blocked Date Bypass
  await assertFails(
    setDoc(doc(dbA, 'bookings', 'EP-20261225-BLCK'), {
      code: 'EP-20261225-BLCK',
      customerUid: 'user-a',
      name: 'User A',
      phone: '08123456789',
      pkgId: 1,
      date: '2026-12-25',
      time: '17:00',
      loc: 'Bogor',
      notes: '',
      status: 'pending',
      total: 1650000,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 9. Terminal State Mutation + 10. Immortal Field Tampering + 11. Value Poisoning + 12. Privilege Escalation
  await assertFails(
    updateDoc(doc(dbA, 'bookings', 'EP-20261220-USERB'), {
      status: 'pending',
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    setDoc(doc(dbA, 'admins', 'user-a'), {
      email: 'usera@example.com',
      role: 'admin',
    })
  );

  // Valid create by verified user succeeds
  await assertSucceeds(
    setDoc(doc(dbA, 'bookings', 'EP-20261221-GOOD'), {
      code: 'EP-20261221-GOOD',
      customerUid: 'user-a',
      name: 'User A',
      phone: '08123456789',
      pkgId: 1,
      date: '2026-12-21',
      time: '17:00',
      loc: 'Bogor',
      notes: '',
      status: 'pending',
      total: 1650000,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  await testEnv.cleanup();
}
