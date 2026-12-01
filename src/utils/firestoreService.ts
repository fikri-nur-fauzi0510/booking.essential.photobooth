import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  ADMIN_EMAIL,
  OperationType,
  db,
  handleFirestoreError,
} from '../firebase';
import {
  BlockedDate,
  BookingItem,
  BookingStatus,
  PackageItem,
  createSeedDB,
} from '../data/photoboothData';

const clampStr = (val: string | undefined, max: number): string =>
  (val ?? '').trim().slice(0, max);

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === ADMIN_EMAIL) return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists() && snap.data()?.role === 'admin';
  } catch {
    return false;
  }
}

export function subscribePackages(
  onData: (packages: PackageItem[], isFromFirestore: boolean) => void
): Unsubscribe {
  const path = 'packages';
  const q = query(collection(db, path), orderBy('id', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(createSeedDB().packages, false);
        return;
      }
      const items: PackageItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: Number(data.id),
          cat: String(data.cat ?? 'Paket'),
          name: String(data.name ?? ''),
          price: Number(data.price ?? 0),
          duration: String(data.duration ?? '-'),
          features: Array.isArray(data.features)
            ? data.features.map((f) => String(f))
            : ['Fasilitas menyesuaikan'],
          active: Boolean(data.active),
        };
      });
      onData(items, true);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeBlockedDates(
  onData: (blocked: BlockedDate[]) => void
): Unsubscribe {
  const path = 'blockedDates';
  const q = query(collection(db, path), orderBy('date', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: BlockedDate[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          date: String(data.date ?? d.id),
          note: String(data.note ?? 'Ditutup oleh admin'),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeBookings(
  user: User,
  isAdmin: boolean,
  onData: (bookings: BookingItem[]) => void
): Unsubscribe {
  const path = 'bookings';
  const q = isAdmin
    ? query(collection(db, path))
    : query(collection(db, path), where('customerUid', '==', user.uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => {
          const data = d.data();
          const createdMs =
            typeof data.createdAt?.toMillis === 'function'
              ? data.createdAt.toMillis()
              : 0;
          const booking: BookingItem & { _createdMs: number } = {
            code: String(data.code ?? d.id),
            customerUid: typeof data.customerUid === 'string' ? data.customerUid : undefined,
            name: String(data.name ?? ''),
            phone: String(data.phone ?? ''),
            pkgId: Number(data.pkgId ?? 0),
            date: String(data.date ?? ''),
            time: String(data.time ?? ''),
            loc: String(data.loc ?? ''),
            notes: String(data.notes ?? ''),
            status: (data.status as BookingStatus) ?? 'pending',
            total: Number(data.total ?? 0),
            paid: typeof data.paid === 'number' ? data.paid : undefined,
            paymentMethod:
              typeof data.paymentMethod === 'string' ? data.paymentMethod : undefined,
            paymentType:
              data.paymentType === 'dp' || data.paymentType === 'full'
                ? data.paymentType
                : undefined,
            paymentAmount:
              typeof data.paymentAmount === 'number' ? data.paymentAmount : undefined,
            paymentProofName:
              typeof data.paymentProofName === 'string'
                ? data.paymentProofName
                : undefined,
            paymentProofDataUrl:
              typeof data.paymentProofDataUrl === 'string'
                ? data.paymentProofDataUrl
                : undefined,
            paymentRef:
              typeof data.paymentRef === 'string' ? data.paymentRef : undefined,
            paidAt: typeof data.paidAt === 'string' ? data.paidAt : undefined,
            _createdMs: createdMs,
          };
          return booking;
        })
        .sort((a, b) => b._createdMs - a._createdMs)
        .map(({ _createdMs: _unused, ...rest }) => rest);

      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function seedInitialCatalogIfAdmin(): Promise<void> {
  const seeded = createSeedDB();
  const batch = writeBatch(db);
  for (const pkg of seeded.packages) {
    const ref = doc(db, 'packages', String(pkg.id));
    batch.set(ref, {
      id: pkg.id,
      cat: clampStr(pkg.cat, 60),
      name: clampStr(pkg.name, 120),
      price: Number(pkg.price),
      duration: clampStr(pkg.duration, 40),
      features: pkg.features.slice(0, 12).map((f) => clampStr(f, 200)),
      active: Boolean(pkg.active),
      updatedAt: serverTimestamp(),
    });
  }
  for (const blk of seeded.blocked) {
    const ref = doc(db, 'blockedDates', blk.date);
    batch.set(ref, {
      date: blk.date,
      note: clampStr(blk.note, 200),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'packages');
  }
}

export async function createBookingInDb(
  booking: BookingItem,
  customerUid: string
): Promise<void> {
  const path = `bookings/${booking.code}`;
  try {
    await setDoc(doc(db, 'bookings', booking.code), {
      code: clampStr(booking.code, 40),
      customerUid: clampStr(customerUid, 128),
      name: clampStr(booking.name, 100),
      phone: clampStr(booking.phone, 30),
      pkgId: Number(booking.pkgId),
      date: clampStr(booking.date, 10),
      time: clampStr(booking.time, 5),
      loc: clampStr(booking.loc, 300),
      notes: clampStr(booking.notes, 500),
      status: 'pending',
      total: Number(booking.total),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitPaymentInDb(
  code: string,
  payload: {
    paid: 0.5 | 1;
    paymentType: 'dp' | 'full';
    paymentAmount: number;
    paymentMethod: string;
    paymentRef?: string;
    paymentProofName?: string;
    paymentProofDataUrl?: string;
    paidAt: string;
  }
): Promise<void> {
  const path = `bookings/${code}`;
  const updateBody: Record<string, unknown> = {
    status: 'paid',
    paid: payload.paid,
    paymentType: payload.paymentType,
    paymentAmount: Number(payload.paymentAmount),
    paymentMethod: clampStr(payload.paymentMethod, 100),
    paidAt: clampStr(payload.paidAt, 60),
    updatedAt: serverTimestamp(),
  };

  if (payload.paymentRef?.trim()) {
    updateBody.paymentRef = clampStr(payload.paymentRef, 120);
  }
  if (payload.paymentProofName?.trim()) {
    updateBody.paymentProofName = clampStr(payload.paymentProofName, 160);
  }
  if (payload.paymentProofDataUrl?.trim()) {
    updateBody.paymentProofDataUrl = payload.paymentProofDataUrl.slice(0, 350000);
  }

  try {
    await updateDoc(doc(db, 'bookings', code), updateBody);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelBookingInDb(code: string): Promise<void> {
  const path = `bookings/${code}`;
  try {
    await updateDoc(doc(db, 'bookings', code), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateBookingStatusInDb(
  code: string,
  status: BookingStatus
): Promise<void> {
  const path = `bookings/${code}`;
  try {
    if (status === 'pending') {
      await updateDoc(doc(db, 'bookings', code), {
        status: 'pending',
        paid: deleteField(),
        paymentAmount: deleteField(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'bookings', code), {
        status,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function savePackageInDb(pkg: PackageItem): Promise<void> {
  const path = `packages/${pkg.id}`;
  try {
    await setDoc(doc(db, 'packages', String(pkg.id)), {
      id: Number(pkg.id),
      cat: clampStr(pkg.cat, 60) || 'Paket',
      name: clampStr(pkg.name, 120) || 'Paket Baru',
      price: Math.max(0, Number(pkg.price) || 0),
      duration: clampStr(pkg.duration, 40) || '-',
      features:
        pkg.features.length > 0
          ? pkg.features.slice(0, 12).map((f) => clampStr(f, 200) || '-')
          : ['Fasilitas menyesuaikan'],
      active: Boolean(pkg.active),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updatePackageFieldInDb<K extends keyof PackageItem>(
  pkg: PackageItem,
  field: K,
  value: PackageItem[K]
): Promise<void> {
  const path = `packages/${pkg.id}`;
  const updated: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (field === 'name') updated.name = clampStr(String(value), 120) || 'Paket';
  else if (field === 'price') updated.price = Math.max(0, Number(value) || 0);
  else if (field === 'duration') updated.duration = clampStr(String(value), 40) || '-';
  else if (field === 'cat') updated.cat = clampStr(String(value), 60) || 'Paket';
  else if (field === 'active') updated.active = Boolean(value);

  try {
    await updateDoc(doc(db, 'packages', String(pkg.id)), updated);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePackageInDb(id: number): Promise<void> {
  const path = `packages/${id}`;
  try {
    await deleteDoc(doc(db, 'packages', String(id)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function blockDatesInDb(
  dates: string[],
  note: string
): Promise<void> {
  if (dates.length === 0) return;
  const cleanNote = clampStr(note, 200) || 'Ditutup oleh admin';
  const batch = writeBatch(db);
  for (const ds of dates) {
    batch.set(doc(db, 'blockedDates', ds), {
      date: ds,
      note: cleanNote,
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'blockedDates');
  }
}

export async function unblockDateInDb(dateStr: string): Promise<void> {
  const path = `blockedDates/${dateStr}`;
  try {
    await deleteDoc(doc(db, 'blockedDates', dateStr));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function resetCatalogOrBlockedInDb(options: {
  resetPackages?: boolean;
  existingPackages?: PackageItem[];
  resetBlocked?: boolean;
  existingBlocked?: BlockedDate[];
  clearBookings?: boolean;
  existingBookings?: BookingItem[];
}): Promise<void> {
  const seeded = createSeedDB();
  const batch = writeBatch(db);

  if (options.resetPackages) {
    for (const p of options.existingPackages ?? []) {
      batch.delete(doc(db, 'packages', String(p.id)));
    }
    for (const p of seeded.packages) {
      batch.set(doc(db, 'packages', String(p.id)), {
        id: p.id,
        cat: p.cat,
        name: p.name,
        price: p.price,
        duration: p.duration,
        features: p.features,
        active: p.active,
        updatedAt: serverTimestamp(),
      });
    }
  }

  if (options.resetBlocked) {
    for (const b of options.existingBlocked ?? []) {
      batch.delete(doc(db, 'blockedDates', b.date));
    }
    for (const b of seeded.blocked) {
      batch.set(doc(db, 'blockedDates', b.date), {
        date: b.date,
        note: b.note,
        updatedAt: serverTimestamp(),
      });
    }
  }

  if (options.clearBookings) {
    for (const bk of options.existingBookings ?? []) {
      batch.delete(doc(db, 'bookings', bk.code));
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-reset');
  }
}
