'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Calculator,
  ShieldCheck,
  Landmark,
  ClipboardCheck,
  TrendingUp,
  Briefcase,
  Scale,
  Phone,
  Mail,
  MapPin,
  MessageCircle,
  ArrowRight,
  Lock,
  LogIn,
  CheckCircle2,
  Building2,
  Award,
  Clock,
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
    accent: 'text-[#0F2942] bg-[#EEF3F8] border-[#CBD8E6]',
  },
  {
    title: 'Income Tax Return (ITR)',
    desc: 'ITR filing for individuals, proprietorships, partnership firms, HUFs, and companies with tax planning and refund tracking.',
    icon: Calculator,
    accent: 'text-[#0F2942] bg-[#EEF3F8] border-[#CBD8E6]',
  },
  {
    title: 'Tax & Statutory Audit',
    desc: 'Tax audits under Section 44AB, statutory company audits, internal audits, and compliance certifications.',
    icon: ShieldCheck,
    accent: 'text-[#8C6214] bg-[#FDF6E7] border-[#E8D39B]',
  },
  {
    title: 'TDS & TCS Compliance',
    desc: 'Monthly challan calculation, quarterly 24Q / 26Q / 27Q returns, Form 16 / 16A generation, and TRACES corrections.',
    icon: ClipboardCheck,
    accent: 'text-[#0F2942] bg-[#EEF3F8] border-[#CBD8E6]',
  },
  {
    title: 'Company, LLP & ROC Filings',
    desc: 'Private Limited / LLP incorporation, MCA annual filings (AOC-4, MGT-7), DIR-3 KYC, and secretarial compliance.',
    icon: Landmark,
    accent: 'text-[#8C6214] bg-[#FDF6E7] border-[#E8D39B]',
  },
  {
    title: 'Accounting & Bookkeeping',
    desc: 'End-to-end Tally bookkeeping, bank reconciliation, balance sheet finalization, and monthly MIS reporting.',
    icon: Briefcase,
    accent: 'text-[#0F2942] bg-[#EEF3F8] border-[#CBD8E6]',
  },
  {
    title: 'CMA Data & Project Reports',
    desc: 'Bankable CMA reports, projected balance sheets, net-worth certificates, and turnover certificates for business loans.',
    icon: TrendingUp,
    accent: 'text-[#8C6214] bg-[#FDF6E7] border-[#E8D39B]',
  },
  {
    title: 'Tax Notices & Advisory',
    desc: 'Representation and drafting replies for Income Tax & GST scrutiny, assessments, and business structuring advice.',
    icon: Scale,
    accent: 'text-[#0F2942] bg-[#EEF3F8] border-[#CBD8E6]',
  },
];

function CaLogoBadge() {
  return (
    <div className="h-11 w-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center shadow-sm shrink-0 overflow-hidden">
      <svg viewBox="0 0 64 64" className="h-9 w-9" aria-label="CA India Logo" role="img">
        <text
          x="7"
          y="39"
          fontFamily="Arial, Helvetica, sans-serif"
          fontWeight="900"
          fontSize="30"
          fill="#0F2942"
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
          stroke="#D4A017"
          strokeWidth="2.8"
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
        // ignore invalid profile JSON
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
      window.open(
        `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`,
        '_blank',
        'noopener,noreferrer'
      );
    }

    setEnquirySent(true);
    setEnquiry({ name: '', mobile: '', service: SERVICES[0].title, message: '' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-slate-900">
      {/* Top Authority Strip */}
      <div className="bg-[#091A2C] text-slate-200 text-xs border-b border-amber-500/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 truncate">
            <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              Tohana, Haryana
            </span>
            {profile.phone && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-300">
                <Phone className="h-3.5 w-3.5 shrink-0" />
                {profile.phone}
              </span>
            )}
          </div>
          <span className="hidden md:inline text-slate-300">
            GST • Income Tax • Statutory &amp; Tax Audit • ROC Advisory
          </span>
        </div>
      </div>

      {/* Sticky Navigation */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CaLogoBadge />
            <div>
              <span className="block font-bold text-base leading-none text-[#0F2942]">
                {profile.firmName || 'C.A. TOHANA'}
              </span>
              <span className="text-[11px] font-semibold tracking-wide uppercase text-[#B4821E]">
                Chartered Accountants
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-700">
            <a href="#services" className="hover:text-[#0F2942] transition">Services</a>
            <a href="#about" className="hover:text-[#0F2942] transition">Why Us</a>
            <a href="#contact" className="hover:text-[#0F2942] transition">Contact</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/employee-portal"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:border-[#0F2942] transition"
            >
              <LogIn className="h-3.5 w-3.5 text-emerald-700" />
              <span className="hidden sm:inline">Employee Login</span>
              <span className="sm:hidden">Staff</span>
            </Link>

            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F2942] hover:bg-[#173B5E] text-white text-xs font-semibold shadow-sm transition"
            >
              <Lock className="h-3.5 w-3.5 text-amber-300" />
              <span>Admin Login</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Deep Navy Corporate Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#071526] via-[#0E2947] to-[#163B63] text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 20%, #E5B84B 0%, transparent 38%), linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '100% 100%, 48px 48px, 48px 48px',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-amber-400/40 text-xs font-semibold text-amber-200">
                <Award className="h-3.5 w-3.5 text-amber-300" />
                Trusted Chartered Accountancy Practice • Tohana, Haryana
              </span>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-white">
                Complete Tax, GST, Audit &amp; Business Compliance Under One Roof.
              </h1>

              <p className="text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
                {profile.firmName || 'C.A. TOHANA'} delivers reliable GST filings, Income Tax returns,
                statutory audits, accounting, and financial advisory for businesses, traders, agro-industries,
                and individuals.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#E5B84B] hover:bg-[#D4A437] text-[#081728] text-sm font-bold shadow-lg transition"
                >
                  Book a Consultation
                  <ArrowRight className="h-4 w-4" />
                </a>

                <a
                  href="#services"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/25 text-white text-sm font-semibold transition"
                >
                  Explore Services
                </a>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/15 max-w-xl">
                <div>
                  <p className="text-xl sm:text-2xl font-extrabold text-amber-300">100%</p>
                  <p className="text-xs text-slate-300">Statutory Focus</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-extrabold text-white">GST &amp; ITR</p>
                  <p className="text-xs text-slate-300">End-to-End Filing</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-extrabold text-white">Live Desk</p>
                  <p className="text-xs text-slate-300">Dedicated Tracking</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-white text-slate-900 p-6 sm:p-8 shadow-2xl border-t-4 border-[#D4A437] space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-[#0F2942]">Core Compliance Calendar</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Key statutory due dates tracked for our clients.
                    </p>
                  </div>
                  <Clock className="h-5 w-5 text-[#B4821E] shrink-0" />
                </div>

                <div className="space-y-2.5 text-sm">
                  {[
                    { label: 'TDS / TCS Monthly Payment', due: '7th of every month' },
                    { label: 'GSTR-1 Monthly Filing', due: '11th of every month' },
                    { label: 'GSTR-3B Monthly Return', due: '20th of every month' },
                    { label: 'Income Tax Return (Non-Audit)', due: '31st July (Annual)' },
                    { label: 'Tax Audit Report (u/s 44AB)', due: '30th September (Annual)' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-3 rounded-xl bg-[#F7F9FC] px-3.5 py-2.5 border border-slate-200/80"
                    >
                      <span className="font-medium text-slate-800">{item.label}</span>
                      <span className="text-xs font-bold text-[#0F2942] shrink-0">
                        {item.due}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[#B4821E]">
            Practice Areas
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F2942]">
            Our Professional Services
          </h2>
          <p className="text-sm text-slate-600">
            Comprehensive taxation, auditing, and corporate compliance solutions tailored for growing businesses.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SERVICES.map(({ title, desc, icon: Icon, accent }) => (
            <div
              key={title}
              className="rounded-2xl bg-white border border-slate-200/90 hover:border-[#0F2942]/40 p-6 space-y-3.5 shadow-sm hover:shadow-md transition flex flex-col"
            >
              <div className={`h-11 w-11 rounded-xl border flex items-center justify-center ${accent}`}>
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-base text-[#0F2942]">{title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed flex-1">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why Choose Us Banner */}
      <section id="about" className="bg-[#0F2942] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl bg-white/5 border border-white/15 p-6 space-y-2.5">
            <CheckCircle2 className="h-6 w-6 text-amber-300" />
            <h3 className="font-bold text-base">Timely Filing Guarantee</h3>
            <p className="text-xs text-slate-200 leading-relaxed">
              Structured compliance tracking for GST, ITR, TDS, and Audit deadlines so you avoid late fees and penalties.
            </p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/15 p-6 space-y-2.5">
            <Building2 className="h-6 w-6 text-amber-300" />
            <h3 className="font-bold text-base">Dedicated Staff Support</h3>
            <p className="text-xs text-slate-200 leading-relaxed">
              Every client is assigned a dedicated account handler for fast document collection, queries, and updates.
            </p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/15 p-6 space-y-2.5">
            <ShieldCheck className="h-6 w-6 text-amber-300" />
            <h3 className="font-bold text-base">Transparent &amp; Digital</h3>
            <p className="text-xs text-slate-200 leading-relaxed">
              Clean digital fee receipts, UPI payment links, and organized financial records ready for banks and assessments.
            </p>
          </div>
        </div>
      </section>

      {/* Contact & Enquiry Section */}
      <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 pb-20 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 rounded-2xl bg-[#0F2942] text-white p-6 sm:p-8 space-y-6 shadow-lg">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-amber-300">
                Get In Touch
              </span>
              <h2 className="text-2xl font-bold mt-1">Contact Our Office</h2>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Visit our office in Tohana or send an enquiry to discuss your taxation and compliance needs.
              </p>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Office Address</p>
                  <p className="text-xs text-slate-300">
                    {profile.address || 'Tohana, District Fatehabad, Haryana - 125120'}
                  </p>
                </div>
              </div>

              {profile.phone && (
                <div className="flex items-start gap-3">
                  <Phone className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Phone / WhatsApp</p>
                    <p className="text-xs text-slate-300">{profile.phone}</p>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Email</p>
                  <p className="text-xs text-slate-300">{profile.email || 'office@catohana.com'}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-4 shadow-sm">
            <h2 className="text-xl font-bold text-[#0F2942]">Send a Service Enquiry</h2>

            {enquirySent && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 flex items-center gap-2">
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
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                />
                <input
                  required
                  placeholder="Mobile / WhatsApp Number *"
                  value={enquiry.mobile}
                  onChange={(e) => setEnquiry({ ...enquiry, mobile: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>

              <select
                value={enquiry.service}
                onChange={(e) => setEnquiry({ ...enquiry, service: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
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
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              />

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0F2942] hover:bg-[#173B5E] text-white text-sm font-semibold shadow-sm transition"
              >
                <MessageCircle className="h-4 w-4 text-amber-300" />
                Submit Enquiry
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Dark Navy Footer */}
      <footer className="mt-auto bg-[#091A2C] text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs">
          <p>© {new Date().getFullYear()} {profile.firmName || 'C.A. TOHANA'}. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/employee-portal" className="hover:text-amber-300 font-medium transition">
              Employee Portal
            </Link>
            <Link href="/dashboard" className="hover:text-amber-300 font-medium transition">
              Admin Panel
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
