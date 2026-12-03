import React from 'react';
import sanadLogo from '../assets/sanad-logo.png';

// Why: Custom SVG illustrations strictly using the Soft Blue palette (#F5F8FC, #E1EBF7, #B5CBE8, #547EAD, #294B72)
// so the brand stays visually cohesive without stock images or generic glowing AI clichés.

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

export function AudienceIllustration({ type }) {
  if (type === 'kids') {
    return (
      <svg viewBox="0 0 220 120" className="journey-svg" aria-hidden="true">
        <rect x="8" y="8" width="204" height="104" rx="16" fill="#F5F8FC" />
        <circle cx="54" cy="60" r="26" fill="#E1EBF7" />
        <path d="M44 62L51 69L65 53" stroke="#294B72" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="94" y="32" width="96" height="18" rx="9" fill="#B5CBE8" />
        <rect x="94" y="58" width="72" height="12" rx="6" fill="#547EAD" fillOpacity="0.45" />
        <rect x="94" y="78" width="52" height="12" rx="6" fill="#294B72" fillOpacity="0.2" />
        <circle cx="182" cy="82" r="10" fill="#547EAD" />
        <path d="M182 77V87M177 82H187" stroke="#F5F8FC" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (type === 'adults') {
    return (
      <svg viewBox="0 0 220 120" className="journey-svg" aria-hidden="true">
        <rect x="8" y="8" width="204" height="104" rx="16" fill="#F5F8FC" />
        <rect x="26" y="26" width="76" height="68" rx="12" fill="#E1EBF7" stroke="#B5CBE8" strokeWidth="1.5" />
        <rect x="36" y="40" width="56" height="8" rx="4" fill="#547EAD" />
        <rect x="36" y="56" width="42" height="8" rx="4" fill="#B5CBE8" />
        <rect x="36" y="72" width="48" height="8" rx="4" fill="#294B72" fillOpacity="0.25" />
        <rect x="114" y="26" width="80" height="30" rx="10" fill="#294B72" />
        <rect x="124" y="38" width="44" height="6" rx="3" fill="#F5F8FC" />
        <rect x="114" y="64" width="80" height="30" rx="10" fill="#E1EBF7" />
        <path d="M126 79H162" stroke="#547EAD" strokeWidth="4" strokeLinecap="round" />
        <circle cx="176" cy="79" r="5" fill="#547EAD" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 220 120" className="journey-svg" aria-hidden="true">
      <rect x="8" y="8" width="204" height="104" rx="16" fill="#F5F8FC" />
      <rect x="28" y="24" width="164" height="72" rx="14" fill="#FFFFFF" stroke="#B5CBE8" strokeWidth="1.5" />
      <circle cx="58" cy="60" r="18" fill="#E1EBF7" />
      <text x="58" y="65" textAnchor="middle" fill="#294B72" fontSize="15" fontWeight="700">1</text>
      <rect x="88" y="46" width="84" height="10" rx="5" fill="#294B72" />
      <rect x="88" y="64" width="60" height="8" rx="4" fill="#547EAD" fillOpacity="0.55" />
    </svg>
  );
}
