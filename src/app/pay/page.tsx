'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Building2, Copy, CheckCircle2, Smartphone } from 'lucide-react';
import { formatINR } from '@/lib/formatters';

function PayContent() {
  const params = useSearchParams();
  const [copied, setCopied] = React.useState(false);

  const firm = params.get('f') || 'CA TOHANA';
  const client = params.get('n') || 'Valued Client';
  const code = params.get('c') || '';
  const amount = Number(params.get('a') || 0);
  const upiId = params.get('u') || '';

  const upiParams = new URLSearchParams({
    pa: upiId,
    pn: firm,
    cu: 'INR',
    tn: code ? `Fees-${code}` : 'Professional Fees',
  });
  if (amount > 0) upiParams.set('am', amount.toFixed(2));

  const upiUrl = `upi://pay?${upiParams.toString()}`;
  const gpayUrl = `tez://upi/pay?${upiParams.toString()}`;
  const phonepeUrl = `phonepe://pay?${upiParams.toString()}`;
  const paytmUrl = `paytmmp://pay?${upiParams.toString()}`;

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiUrl)}`;

  const copyUpi = () => {
    if (!upiId) return;
    navigator.clipboard.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-md mx-auto my-6">
      <div className="card-3d rounded-3xl p-6 space-y-5 text-center">
        <div className="flex flex-col items-center gap-2">
          <div className="h-12 w-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg">
            <Building2 className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold">{firm}</h1>
          <p className="text-xs text-slate-500">Official Professional Fee Payment</p>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 space-y-1">
          <p className="text-xs text-slate-500">Client</p>
          <p className="font-semibold text-base">{client}</p>
          {code && <p className="text-xs font-mono text-slate-400">{code}</p>}
          {amount > 0 && (
            <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 pt-2">
              {formatINR(amount)}
            </p>
          )}
        </div>

        {upiId ? (
          <>
            <div className="flex flex-col items-center gap-2">
              <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrImageUrl} alt="UPI QR Code" className="h-44 w-44" />
              </div>
              <button
                onClick={copyUpi}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600"
              >
                {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>UPI ID: <strong>{upiId}</strong> {copied ? '(Copied!)' : '(Tap to Copy)'}</span>
              </button>
            </div>

            <div className="space-y-2.5 pt-2">
              <a
                href={upiUrl}
                className="btn-3d w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
              >
                <Smartphone className="h-4 w-4" />
                Pay via Any UPI App
              </a>

              <div className="grid grid-cols-3 gap-2 text-xs font-semibold">
                <a
                  href={gpayUrl}
                  className="py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Google Pay
                </a>
                <a
                  href={phonepeUrl}
                  className="py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  PhonePe
                </a>
                <a
                  href={paytmUrl}
                  className="py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Paytm
                </a>
              </div>
            </div>
          </>
        ) : (
          <p className="text-sm text-amber-600">
            Firm UPI ID is not configured yet. Please add it in Settings.
          </p>
        )}

        <p className="text-[11px] text-slate-400">
          After payment, please share the screenshot on WhatsApp for your official receipt.
        </p>
      </div>
    </div>
  );
}

export default function PayPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading payment page...</div>}>
      <PayContent />
    </Suspense>
  );
}
