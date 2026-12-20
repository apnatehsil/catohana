'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FileText, Calculator, ShieldCheck, Landmark, ClipboardCheck,
  TrendingUp, Briefcase, Scale, Phone, Mail, MapPin,
  MessageCircle, ArrowRight, Lock, LogIn, CheckCircle2,
} from 'lucide-react';

interface FirmProfileLite {
  firmName?: string;
  address?: string;
  gstin?: string;
  phone?: string;
  email?: string;
}

const PROFILE_KEY = 'catohana_firm_profile_v1';

const SERVICES = [
  {
    title: 'GST Registration & Returns',
    desc: 'New GST registration, monthly/quarterly GSTR-1 & GSTR-3B filings, GSTR-9 annual returns, and GST notice replies.',
    icon: FileText,
    color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/50',
  },
  {
    title: 'Income Tax Return (ITR)',
    desc: 'ITR filing for individuals, proprietorships, partnership firms, HUFs, and companies with tax planning and refund tracking.',
    icon: Calculator,
    color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50',
  },
  {
    title: 'Tax & Statutory Audit',
    desc: 'Tax audits under Section 44AB, statutory company audits, internal audits, and compliance certifications.',
    icon: ShieldCheck,
    color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50',
  },
  {
    title: 'TDS & TCS Compliance',
    desc: 'Monthly challan calculation, quarterly 24Q / 26Q / 27Q returns, Form 16 / 16A generation, and TRACES corrections.',
    icon: ClipboardCheck,
    color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50',
  },
  {
    title: 'Company, LLP & ROC Filings',
    desc: 'Private Limited / LLP incorporation, MCA annual filings (AOC-4, MGT-7), DIR-3 KYC, and secretarial compliance.',
    icon: Landmark,
    color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/50',
  },
  {
    title: 'Accounting & Bookkeeping',
    desc: 'End-to-end Tally bookkeeping, bank reconciliation, balance sheet finalization, and monthly MIS reporting.',
    icon: Briefcase,
    color: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/50',
  },
  {
    title: 'CMA Data & Project Reports',
    desc: 'Bankable CMA reports, projected balance sheets, net-worth certificates, and turnover certificates for business loans.',
    icon: TrendingUp,
    color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/50',
  },
  {
    title: 'Tax Notices & Advisory',
    desc: 'Representation and drafting replies for Income Tax & GST scrutiny, assessments, and business structuring advice.',
    icon: Scale,
    color: 'text-teal-600 bg-teal-50 dark:bg-teal-950/50',
  },
];

function CaLogoBadge() {
  return (
    <div className="h-10 w-10 rounded-xl bg-white border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-[0_4px_0_#1e3a8a,0_8px_16px_rgba(30,58,138,0.22)] shrink-0 overflow-hidden">
      <svg viewBox="0 0 64 64" className="h-9 w-9" aria-label="CA India Logo" role="img">
        <text
          x="7"
          y="39"
          fontFamily="Arial, Helvetica, sans-serif"
          fontWeight="900"
          fontSize="30"
          fill="#1B4F9C"
          letterSpacing="-1"
        >
          CA
        </text>
        <path
          d="M12 46 L27 53 L54 38"
          fill="none"
          stroke="#138808"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M42 44.5 L54 38"
          fill="none"
          stroke="#FF9933"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export default function PublicHomePage() {
  const [profile, setProfile] = useState<FirmProfileLite>({
    firmName: 'C.A. TOHANA',
    address: 'Tohana, District Fatehabad, Haryana - 125120',
    phone: '',
    email: 'office@catohana.com',
  });

  const [enquiry, setEnquiry] = useState({
    name: '',
    mobile: '',
    service: SERVICES[0].title,
    message: '',
  });
  const [enquirySent, setEnquirySent] = useState(false);

  useEffect(() => {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as FirmProfileLite;
        setProfile((prev) => ({
          firmName: parsed.firmName || prev.firmName,
          address: parsed.address || prev.address,
          gstin: parsed.gstin || '',
          phone: parsed.phone || '',
          email: parsed.email || prev.email,
        }));
      } catch {
        // ignore
      }
    }
  }, []);

  const handleEnquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const officeDigits = (profile.phone || '').replace(/\D/g, '');
    const msg = [
      `Hello ${profile.firmName || 'C.A. TOHANA'},`,
      `Name: ${enquiry.name}`,
      `Mobile: ${enquiry.mobile}`,
      `Service Needed: ${enquiry.service}`,
      enquiry.message ? `Details: ${enquiry.message}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    if (officeDigits.length >= 10) {
      const waPhone = officeDigits.length === 10 ? `91${officeDigits}` : officeDigits;
      window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    }

    setEnquirySent(true);
    setEnquiry({ name: '', mobile: '', service: SERVICES[0].title, message: '' });
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Public Navbar */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <CaLogoBadge />
            <div>
              <span className="block font-bold text-base leading-none text-slate-900 dark:text-white">
                {profile.firmName || 'C.A. TOHANA'}
              </span>
              <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                Chartered Accountants
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#services" className="hover:text-indigo-600 transition">Services</a>
            <a href="#about" className="hover:text-indigo-600 transition">Why Us</a>
            <a href="#contact" className="hover:text-indigo-600 transition">Contact</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/employee-portal"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-500 transition"
            >
              <LogIn className="h-3.5 w-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Employee Login</span>
              <span className="sm:hidden">Staff</span>
            </Link>

            <Link
              href="/dashboard"
              className="btn-3d inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Admin Login</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              Trusted Chartered Accountancy Practice • Tohana, Haryana
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
              Complete Tax, GST, Audit &amp; Business Compliance Under One Roof.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl">
              {profile.firmName || 'C.A. TOHANA'} delivers reliable GST filings, Income Tax returns,
              statutory audits, accounting, and financial advisory for businesses, traders, agro-industries,
              and individuals.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#contact"
                className="btn-3d inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
              >
                Book a Consultation
                <ArrowRight className="h-4 w-4" />
              </a>

              <a
                href="#services"
                className="card-3d inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Explore Services
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="card-3d rounded-3xl p-6 sm:p-8 space-y-5">
              <h2 className="text-lg font-bold">Core Compliance Calendar</h2>
              <p className="text-xs text-slate-500">
                Never miss a statutory deadline. Our team manages timely filings across all major portals.
              </p>
              <div className="space-y-3 text-sm">
                {[
                  { label: 'TDS / TCS Monthly Payment', due: '7th of every month' },
                  { label: 'GSTR-1 Monthly Filing', due: '11th of every month' },
                  { label: 'GSTR-3B Monthly Return', due: '20th of every month' },
                  { label: 'Income Tax Return (Non-Audit)', due: '31st July (Annual)' },
                  { label: 'Tax Audit Report (u/s 44AB)', due: '30th September (Annual)' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 border border-slate-200/70 dark:border-slate-700/70"
                  >
                    <span className="font-medium text-slate-800 dark:text-slate-200">{item.label}</span>
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
                      {item.due}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Our Professional Services</h2>
          <p className="text-sm text-slate-500">
            Comprehensive taxation, auditing, and corporate compliance solutions tailored for growing businesses.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SERVICES.map(({ title, desc, icon: Icon, color }) => (
            <div key={title} className="card-3d rounded-2xl p-5 space-y-3 flex flex-col">
              <div className={`h-11 w-11 rounded-xl flex items-center justify-center ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-base">{title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed flex-1">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Why Choose Us */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="card-3d rounded-3xl p-8 lg:p-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
            <h3 className="font-bold text-base">Timely Filing Guarantee</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Structured compliance tracking for GST, ITR, TDS, and Audit deadlines so you avoid late fees and penalties.
            </p>
          </div>
          <div className="space-y-2">
            <CheckCircle2 className="h-6 w-6 text-indigo-600" />
            <h3 className="font-bold text-base">Dedicated Staff Support</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Every client is assigned a dedicated account handler for fast document collection, queries, and updates.
            </p>
          </div>
          <div className="space-y-2">
            <CheckCircle2 className="h-6 w-6 text-amber-600" />
            <h3 className="font-bold text-base">Transparent &amp; Digital</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Clean digital fee receipts, UPI payment links, and organized financial records ready for banks and assessments.
            </p>
          </div>
        </div>
      </section>

      {/* Contact & Enquiry Section */}
      <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 card-3d rounded-3xl p-6 sm:p-8 space-y-5">
            <h2 className="text-xl font-bold">Contact Our Office</h2>
            <p className="text-xs text-slate-500">
              Visit our office in Tohana or send an enquiry to discuss your taxation and compliance needs.
            </p>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Office Address</p>
                  <p className="text-xs text-slate-500">
                    {profile.address || 'Tohana, District Fatehabad, Haryana - 125120'}
                  </p>
                </div>
              </div>

              {profile.phone && (
                <div className="flex items-start gap-3">
                  <Phone className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Phone / WhatsApp</p>
                    <p className="text-xs text-slate-500">{profile.phone}</p>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Email</p>
                  <p className="text-xs text-slate-500">{profile.email || 'office@catohana.com'}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 card-3d rounded-3xl p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-bold">Send a Service Enquiry</h2>

            {enquirySent && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Thank you! Your enquiry has been received. Our team will get back to you shortly.
              </div>
            )}

            <form onSubmit={handleEnquirySubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  required
                  placeholder="Your Name *"
                  value={enquiry.name}
                  onChange={(e) => setEnquiry({ ...enquiry, name: e.target.value })}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm"
                />
                <input
                  required
                  placeholder="Mobile / WhatsApp Number *"
                  value={enquiry.mobile}
                  onChange={(e) => setEnquiry({ ...enquiry, mobile: e.target.value })}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm"
                />
              </div>

              <select
                value={enquiry.service}
                onChange={(e) => setEnquiry({ ...enquiry, service: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm"
              >
                {SERVICES.map((s) => (
                  <option key={s.title} value={s.title}>{s.title}</option>
                ))}
              </select>

              <textarea
                rows={3}
                placeholder="Briefly describe your requirement (optional)..."
                value={enquiry.message}
                onChange={(e) => setEnquiry({ ...enquiry, message: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3.5 py-2.5 text-sm"
              />

              <button
                type="submit"
                className="btn-3d-emerald inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
              >
                <MessageCircle className="h-4 w-4" />
                Submit Enquiry
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {profile.firmName || 'C.A. TOHANA'}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/employee-portal" className="hover:text-indigo-600 font-medium">
              Employee Portal
            </Link>
            <Link href="/dashboard" className="hover:text-indigo-600 font-medium">
              Admin Panel
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
