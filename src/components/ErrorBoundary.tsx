import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan saat menghubungkan ke database.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendlyMsg = 'Terjadi gangguan saat memproses data database. Silakan muat ulang halaman.';
    if (this.state.message.includes('permission-denied') || this.state.message.includes('Missing or insufficient permissions')) {
      friendlyMsg = 'Akses ke database ditolak atau sesi login perlu diperbarui. Silakan muat ulang dan login kembali.';
    } else if (this.state.message.includes('Quota exceeded')) {
      friendlyMsg = 'Batas kuota baca harian database tercapai sementara. Kuota akan pulih kembali besok.';
    }

    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-5 text-[#1e293b]">
        <div className="max-w-md w-full bg-white border border-[#e2e8f0] rounded-2xl p-6 sm:p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="font-serif-display text-xl font-bold text-[#0f172a]">
            Koneksi Database Terganggu
          </h2>
          <p className="text-sm text-[#64748b] mt-2 leading-relaxed">{friendlyMsg}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex items-center justify-center gap-2 bg-[#0f172a] hover:bg-[#1e293b] text-white text-sm font-semibold px-5 py-2.5 rounded-xl cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Muat Ulang Halaman</span>
          </button>
        </div>
      </div>
    );
  }
}
