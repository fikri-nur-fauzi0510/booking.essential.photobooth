export type BookingStatus = 'pending' | 'paid' | 'confirmed' | 'done' | 'cancelled';

export interface PackageItem {
  id: number;
  cat: string;
  name: string;
  price: number;
  duration: string;
  features: string[];
  active: boolean;
}

export type PaymentMethodCategory = 'qris' | 'bank' | 'ewallet';

export interface PaymentMethodOption {
  id: string;
  name: string;
  category: PaymentMethodCategory;
  categoryLabel: string;
  detail: string;
  accountNumber: string;
  accountName: string;
}

export const PAYMENT_METHODS: PaymentMethodOption[] = [
  {
    id: 'qris',
    name: 'QRIS (Semua E-Wallet & M-Banking)',
    category: 'qris',
    categoryLabel: 'QRIS Instan',
    detail: 'Scan kode QR via BCA, Mandiri, GoPay, OVO, DANA, atau ShopeePay',
    accountNumber: 'ID1026008192837',
    accountName: 'Essential Photobooth Indonesia',
  },
  {
    id: 'va-bca',
    name: 'BCA Virtual Account / Transfer',
    category: 'bank',
    categoryLabel: 'Transfer Bank / VA',
    detail: 'Verifikasi otomatis via BCA Mobile & KlikBCA',
    accountNumber: '8801 0812 1818 3144',
    accountName: 'PT Essential Photobooth',
  },
  {
    id: 'va-mandiri',
    name: 'Mandiri Virtual Account',
    category: 'bank',
    categoryLabel: 'Transfer Bank / VA',
    detail: 'Bayar mudah melalui Livin’ by Mandiri',
    accountNumber: '8902 0812 1818 3144',
    accountName: 'PT Essential Photobooth',
  },
  {
    id: 'va-bni',
    name: 'BNI Virtual Account',
    category: 'bank',
    categoryLabel: 'Transfer Bank / VA',
    detail: 'Bayar melalui BNI Mobile Banking atau ATM BNI',
    accountNumber: '8808 0812 1818 3144',
    accountName: 'PT Essential Photobooth',
  },
  {
    id: 'va-bri',
    name: 'BRI Virtual Account (BRIVA)',
    category: 'bank',
    categoryLabel: 'Transfer Bank / VA',
    detail: 'Bayar melalui aplikasi BRImo atau ATM BRI',
    accountNumber: '1288 0812 1818 3144',
    accountName: 'PT Essential Photobooth',
  },
  {
    id: 'gopay',
    name: 'GoPay',
    category: 'ewallet',
    categoryLabel: 'E-Wallet',
    detail: 'Pembayaran instan melalui aplikasi Gojek / GoPay',
    accountNumber: '0812-1818-3144',
    accountName: 'Essential Photobooth',
  },
  {
    id: 'ovo',
    name: 'OVO',
    category: 'ewallet',
    categoryLabel: 'E-Wallet',
    detail: 'Pembayaran instan melalui aplikasi OVO',
    accountNumber: '0812-1818-3144',
    accountName: 'Essential Photobooth',
  },
  {
    id: 'dana',
    name: 'DANA',
    category: 'ewallet',
    categoryLabel: 'E-Wallet',
    detail: 'Pembayaran instan melalui aplikasi DANA',
    accountNumber: '0812-1818-3144',
    accountName: 'Essential Photobooth',
  },
  {
    id: 'shopeepay',
    name: 'ShopeePay',
    category: 'ewallet',
    categoryLabel: 'E-Wallet',
    detail: 'Pembayaran instan melalui aplikasi Shopee',
    accountNumber: '0812-1818-3144',
    accountName: 'Essential Photobooth',
  },
];

export interface BookingItem {
  code: string;
  customerUid?: string;
  name: string;
  phone: string;
  pkgId: number;
  date: string;
  time: string;
  loc: string;
  notes: string;
  status: BookingStatus;
  total: number;
  paid?: number;
  paymentMethod?: string;
  paymentType?: 'dp' | 'full';
  paymentAmount?: number;
  paymentProofName?: string;
  paymentProofDataUrl?: string;
  paymentRef?: string;
  paidAt?: string;
}

export interface BlockedDate {
  date: string;
  note: string;
}

export interface CustomerInfo {
  name: string;
  phone: string;
}

export interface PhotoboothDB {
  packages: PackageItem[];
  bookings: BookingItem[];
  blocked: BlockedDate[];
  customer: CustomerInfo;
}

export const STORAGE_KEY = 'ep_demo_v4';
export const ADMIN_SESSION_KEY = 'ep_admin_session';

export const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: 'Belum Bayar',
  paid: 'Dibayar · Menunggu Konfirmasi',
  confirmed: 'Terkonfirmasi · Terjadwal',
  done: 'Selesai',
  cancelled: 'Dibatalkan',
};

export const STATUS_BADGE_CLASS: Record<BookingStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 border border-amber-200',
  paid: 'bg-blue-50 text-blue-800 border border-blue-200',
  confirmed: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  done: 'bg-slate-100 text-slate-700 border border-slate-200',
  cancelled: 'bg-red-50 text-red-700 border border-red-200',
};

export const TIME_SLOTS = Array.from(
  { length: 24 },
  (_, hour) => `${String(hour).padStart(2, '0')}:00`
);

export const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export const SOCIAL_LINKS = {
  whatsapp: 'https://wa.me/6281218183144',
  instagram: 'https://www.instagram.com/essential_photobooth?fqnt=Z3czbWlweWhra3Bs',
  tiktok: 'https://www.tiktok.com/@essentialphotobooth?_r=1&_t=ZS-9BhYuUALy8S',
};

export const todayStr = (): string => new Date().toISOString().slice(0, 10);

export const formatRupiah = (amount: number): string =>
  'Rp ' + amount.toLocaleString('id-ID');

export function createSeedDB(): PhotoboothDB {
  const t3 = new Date();
  t3.setDate(t3.getDate() + 7);
  const d3 = t3.toISOString().slice(0, 10);

  return {
    packages: [
      {
        id: 1,
        cat: 'Photobooth 2R',
        name: 'Unlimited 2 Jam',
        price: 1650000,
        duration: '2 Jam',
        features: [
          'Photobooth Machine (Photo Strip 2R)',
          'Custom Overlay & Frame Photo',
          'Properti & Lighting Studio',
          'Soft Copy / Boomerang',
          'Free Transport (Bogor Area)',
        ],
        active: true,
      },
      {
        id: 2,
        cat: 'Photobooth 2R',
        name: 'Unlimited 3 Jam',
        price: 2000000,
        duration: '3 Jam',
        features: [
          'Photobooth Machine (Photo Strip 2R)',
          'Custom Overlay & Frame Photo',
          'Properti & Lighting Studio',
          'Soft Copy / Boomerang',
          'Free Transport (Bogor Area)',
        ],
        active: true,
      },
      {
        id: 3,
        cat: 'Photobooth 2R',
        name: 'Unlimited 5 Jam',
        price: 2150000,
        duration: '5 Jam',
        features: [
          'Photobooth Machine (Photo Strip 2R)',
          'Custom Overlay & Frame Photo',
          'Properti & Lighting Studio',
          'Soft Copy / Boomerang',
          'Free Transport (Bogor Area)',
        ],
        active: true,
      },
      {
        id: 4,
        cat: 'Photobooth 2R',
        name: 'Unlimited 8 Jam',
        price: 2450000,
        duration: '8 Jam',
        features: [
          'Photobooth Machine (Photo Strip 2R)',
          'Custom Overlay & Frame Photo',
          'Properti & Lighting Studio',
          'Soft Copy / Boomerang',
          'Free Transport (Bogor Area)',
        ],
        active: true,
      },
      {
        id: 5,
        cat: 'Photobooth 4R',
        name: 'Unlimited 2 Jam',
        price: 1790000,
        duration: '2 Jam',
        features: [
          'Photobooth Machine (Photo Postcard 4R)',
          'Custom Overlay & Frame Photo',
          'Properti & Lighting Studio',
          'Soft Copy / Boomerang',
          'Free Transport (Bogor Area)',
        ],
        active: true,
      },
      {
        id: 6,
        cat: 'Photobooth 4R',
        name: 'Unlimited 3 Jam',
        price: 2150000,
        duration: '3 Jam',
        features: [
          'Photobooth Machine (Photo Postcard 4R)',
          'Custom Overlay & Frame Photo',
          'Properti & Lighting Studio',
          'Soft Copy / Boomerang',
          'Free Transport (Bogor Area)',
        ],
        active: true,
      },
      {
        id: 7,
        cat: 'Photobooth 4R',
        name: 'Unlimited 5 Jam',
        price: 2300000,
        duration: '5 Jam',
        features: [
          'Photobooth Machine (Photo Postcard 4R)',
          'Custom Overlay & Frame Photo',
          'Properti & Lighting Studio',
          'Soft Copy / Boomerang',
          'Free Transport (Bogor Area)',
        ],
        active: true,
      },
      {
        id: 8,
        cat: 'Photobooth 4R',
        name: 'Unlimited 8 Jam',
        price: 2600000,
        duration: '8 Jam',
        features: [
          'Photobooth Machine (Photo Postcard 4R)',
          'Custom Overlay & Frame Photo',
          'Properti & Lighting Studio',
          'Soft Copy / Boomerang',
          'Free Transport (Bogor Area)',
        ],
        active: true,
      },
      {
        id: 9,
        cat: 'Videobooth Spin 360',
        name: 'Unlimited 1 Jam',
        price: 999000,
        duration: '1 Jam',
        features: [
          'Spin 360 Machine',
          'Custom Overlay Video',
          'Free Properti & Lighting',
          'Soft Copy / Boomerang',
          'Free Transport (Bogor Area)',
        ],
        active: true,
      },
      {
        id: 10,
        cat: 'Videobooth Spin 360',
        name: 'Unlimited 2 Jam',
        price: 1350000,
        duration: '2 Jam',
        features: [
          'Spin 360 Machine',
          'Custom Overlay Video',
          'Free Properti & Lighting',
          'Soft Copy / Boomerang',
          'Free Transport (Bogor Area)',
        ],
        active: true,
      },
      {
        id: 11,
        cat: 'Videobooth Spin 360',
        name: 'Unlimited 3 Jam',
        price: 1850000,
        duration: '3 Jam',
        features: [
          'Spin 360 Machine',
          'Custom Overlay Video',
          'Free Properti & Lighting',
          'Soft Copy / Boomerang',
          'Free Transport (Bogor Area)',
        ],
        active: true,
      },
      {
        id: 12,
        cat: 'Videobooth Spin 360',
        name: 'Unlimited 5 Jam',
        price: 2250000,
        duration: '5 Jam',
        features: [
          'Spin 360 Machine',
          'Custom Overlay Video',
          'Free Properti & Lighting',
          'Soft Copy / Boomerang',
          'Free Transport (Bogor Area)',
        ],
        active: true,
      },
      {
        id: 13,
        cat: 'Videobooth Spin 360',
        name: 'Unlimited 8 Jam',
        price: 3000000,
        duration: '8 Jam',
        features: [
          'Spin 360 Machine',
          'Custom Overlay Video',
          'Free Properti & Lighting',
          'Soft Copy / Boomerang',
          'Free Transport (Bogor Area)',
        ],
        active: true,
      },
    ],
    bookings: [],
    blocked: [{ date: d3, note: 'Acara internal perusahaan' }],
    customer: { name: '', phone: '' },
  };
}

export const safeStorage = {
  get(store: 'localStorage' | 'sessionStorage', key: string): string | null {
    try {
      return window[store].getItem(key);
    } catch {
      return null;
    }
  },
  set(store: 'localStorage' | 'sessionStorage', key: string, value: string): boolean {
    try {
      window[store].setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },
  remove(store: 'localStorage' | 'sessionStorage', key: string): void {
    try {
      window[store].removeItem(key);
    } catch {
      // ignore storage errors
    }
  },
};

export function loadDB(): PhotoboothDB {
  try {
    const raw = safeStorage.get('localStorage', STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<PhotoboothDB>) : null;
    const seeded = createSeedDB();
    if (!parsed) return seeded;
    return {
      packages: Array.isArray(parsed.packages) && parsed.packages.length > 0 ? parsed.packages : seeded.packages,
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      blocked: Array.isArray(parsed.blocked) ? parsed.blocked : [],
      customer: parsed.customer ?? { name: '', phone: '' },
    };
  } catch {
    return createSeedDB();
  }
}

export function saveDB(db: PhotoboothDB): void {
  safeStorage.set('localStorage', STORAGE_KEY, JSON.stringify(db));
}
