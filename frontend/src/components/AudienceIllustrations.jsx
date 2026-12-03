import React from 'react';
import sanadLogo from '../assets/sanad-logo.png';

// Why: Render the transparent Sanad PNG logo proportionally across Navbar, Hero, and Footer.
export function BrandLogo({ size = 44 }) {
  return (
    <img
      src={sanadLogo}
      alt="سند | Sanad"
      className="brand-logo-img"
      style={{ height: size, width: 'auto' }}
    />
  );
}

// Why: Rich, expressive Soft Blue + Sanad Teal-Blue gradient SVG illustrations tailored to each age group
// (playful explorer for Kids, productivity workspace for Teens/Adults, calm high-clarity guide for Seniors).
export function AudienceIllustration({ type }) {
  if (type === 'kids') {
    return (
      <svg viewBox="0 0 260 150" className="journey-svg" aria-hidden="true">
        <defs>
          <linearGradient id="kidsBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#DCEBFB" />
          </linearGradient>
          <linearGradient id="sanadGradKids" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#294B72" />
            <stop offset="55%" stopColor="#1D84C6" />
            <stop offset="100%" stopColor="#2CC8B8" />
          </linearGradient>
          <linearGradient id="kidsStar" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#2CC8B8" />
          </linearGradient>
        </defs>
        <rect x="6" y="6" width="248" height="138" rx="22" fill="url(#kidsBg)" />
        {/* Soft ambient glows */}
        <circle cx="58" cy="76" r="42" fill="#FFFFFF" fillOpacity="0.7" />
        <circle cx="218" cy="30" r="14" fill="#2CC8B8" fillOpacity="0.18" />
        <circle cx="26" cy="26" r="8" fill="#547EAD" fillOpacity="0.15" />

        {/* Friendly explorer character */}
        <circle cx="58" cy="60" r="16" fill="url(#sanadGradKids)" />
        <circle cx="52.5" cy="58" r="2.3" fill="#FFFFFF" />
        <circle cx="63.5" cy="58" r="2.3" fill="#FFFFFF" />
        <path d="M52 65.5C54.5 69 61.5 69 64 65.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M35 104C38 86 78 86 81 104" fill="#294B72" />
        <circle cx="75" cy="44" r="6" fill="#2CC8B8" />
        <path d="M75 41v6M72 44h6" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />

        {/* Interactive mission card */}
        <rect x="104" y="24" width="132" height="102" rx="18" fill="#FFFFFF" stroke="#B5CBE8" strokeWidth="1.5" />
        <rect x="118" y="38" width="74" height="11" rx="5.5" fill="url(#sanadGradKids)" />
        <rect x="118" y="57" width="98" height="8" rx="4" fill="#CBDDF2" />
        <rect x="118" y="71" width="66" height="8" rx="4" fill="#E1EBF7" />

        {/* Reward pill + star */}
        <rect x="118" y="88" width="64" height="24" rx="12" fill="#E6F7F5" stroke="#99E6DC" strokeWidth="1" />
        <path d="M130 100L135 105L146 94" stroke="#159A8C" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="152" y="97" width="20" height="6" rx="3" fill="#159A8C" fillOpacity="0.6" />

        <circle cx="210" cy="100" r="13" fill="url(#kidsStar)" />
        <path d="M210 93L212.2 97.4L217 98.1L213.5 101.5L214.3 106.3L210 104L205.7 106.3L206.5 101.5L203 98.1L207.8 97.4Z" fill="#FFFFFF" />
      </svg>
    );
  }

  if (type === 'adults') {
    return (
      <svg viewBox="0 0 260 150" className="journey-svg" aria-hidden="true">
        <defs>
          <linearGradient id="adultsBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F0F6FD" />
            <stop offset="100%" stopColor="#DCE9F9" />
          </linearGradient>
          <linearGradient id="sanadGradAdults" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#294B72" />
            <stop offset="60%" stopColor="#1E78B4" />
            <stop offset="100%" stopColor="#2CC8B8" />
          </linearGradient>
        </defs>
        <rect x="6" y="6" width="248" height="138" rx="22" fill="url(#adultsBg)" />
        {/* Smart workspace window */}
        <rect x="20" y="20" width="144" height="110" rx="16" fill="#FFFFFF" stroke="#B5CBE8" strokeWidth="1.5" />
        <rect x="20" y="20" width="144" height="24" rx="16" fill="#F5F8FC" />
        <circle cx="34" cy="32" r="3.5" fill="#B5CBE8" />
        <circle cx="45" cy="32" r="3.5" fill="#547EAD" />
        <circle cx="56" cy="32" r="3.5" fill="#2CC8B8" />
        <rect x="34" y="54" width="102" height="11" rx="5.5" fill="#294B72" />
        <rect x="34" y="73" width="84" height="8" rx="4" fill="#C4D8F0" />
        <rect x="34" y="87" width="66" height="8" rx="4" fill="#E1EBF7" />
        <rect x="34" y="102" width="114" height="16" rx="8" fill="#E8F3FC" />
        <rect x="40" y="107" width="58" height="6" rx="3" fill="url(#sanadGradAdults)" />

        {/* Elevated AI result card */}
        <rect x="174" y="28" width="66" height="94" rx="16" fill="url(#sanadGradAdults)" />
        <circle cx="207" cy="58" r="16" fill="#FFFFFF" fillOpacity="0.18" />
        <circle cx="207" cy="58" r="11" fill="#FFFFFF" />
        <path d="M202 58L205.5 61.5L213 54" stroke="#1D7EC2" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="187" y="84" width="40" height="7" rx="3.5" fill="#FFFFFF" fillOpacity="0.9" />
        <rect x="193" y="97" width="28" height="5" rx="2.5" fill="#FFFFFF" fillOpacity="0.55" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 260 150" className="journey-svg" aria-hidden="true">
      <defs>
        <linearGradient id="seniorsBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F2F7FD" />
          <stop offset="100%" stopColor="#DFECFA" />
        </linearGradient>
        <linearGradient id="sanadGradSeniors" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#294B72" />
          <stop offset="100%" stopColor="#2CC8B8" />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="248" height="138" rx="22" fill="url(#seniorsBg)" />
      {/* High-clarity serene guide card */}
      <rect x="22" y="22" width="216" height="106" rx="18" fill="#FFFFFF" stroke="#B5CBE8" strokeWidth="1.6" />
      <circle cx="62" cy="75" r="27" fill="#E6F4F9" />
      <circle cx="62" cy="75" r="18" fill="url(#sanadGradSeniors)" />
      <path d="M54 75L59.5 80.5L70.5 68.5" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="104" y="45" width="112" height="15" rx="7.5" fill="#294B72" />
      <rect x="104" y="69" width="90" height="11" rx="5.5" fill="#547EAD" fillOpacity="0.7" />
      <rect x="104" y="90" width="76" height="14" rx="7" fill="#E6F7F5" />
      <rect x="112" y="94.5" width="44" height="5" rx="2.5" fill="#159A8C" />
      <circle cx="206" cy="97" r="7" fill="#2CC8B8" />
    </svg>
  );
}
