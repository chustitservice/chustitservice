import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import qrcode from 'qrcode-generator';
import { CERT_THEMES, certDate, certSentence, certTypeOf, type CertData, type CertStatus } from '../../shared/certificate';
import { QALAMPIR, QALAMPIR_IN, archRow, star } from '../components/motifs';

/**
 * Sertifikat — A4 albom (297×210 mm), 96 dpi da 1123×794.
 * Bitta SVG: admin panelda oldindan koʻrish, PDF (chop etish), PNG va ommaviy tekshiruv sahifasida bir xil.
 */
export const CERT_W = 1123;
export const CERT_H = 794;

const INK = '#0e1430';
const PAPER = '#fbfaf6';
const MUTED = '#6b7187';
const BAND_W = 300;
const X0 = BAND_W + 72; // matn chap chegarasi
const X1 = CERT_W - 70; // matn oʻng chegarasi
const TEXT_W = X1 - X0;

export type CertificateProps = {
  cert: CertData & { number?: string; code?: string; status?: CertStatus };
  /** QR-kod ochadigan toʻliq manzil; boʻlmasa QR oʻrnida namuna */
  verifyUrl?: string;
  className?: string;
  title?: string;
};

/** Soʻzlarni berilgan belgilar sonidan oshmaydigan qatorlarga boʻlish */
function wrap(text: string, max: number, lines: number) {
  const out: string[] = [];
  let cur = '';
  for (const w of text.split(' ')) {
    if ((cur + ' ' + w).trim().length > max && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
  }
  if (cur) out.push(cur);
  if (out.length > lines) {
    const head = out.slice(0, lines - 1);
    return [...head, out.slice(lines - 1).join(' ')];
  }
  return out;
}

function qrPath(text: string) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return { d, n };
}

export function CertificateSVG({ cert, verifyUrl, className, title }: CertificateProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const t = CERT_THEMES[cert.direction] ?? CERT_THEMES.talim;
  const type = certTypeOf(cert.type);
  const name = cert.fullName.trim() || 'Ism Familiya';

  // Ism uzunligiga qarab shrift: Unbounded keng shrift, oʻrtacha harf ≈ 0.7em
  const baseSize = Math.max(26, Math.min(54, TEXT_W / (name.length * 0.7)));
  const nameRef = useRef<SVGTextElement>(null);
  const [fitted, setFitted] = useState<{ key: string; size: number } | null>(null);
  const nameSize = fitted?.key === name ? fitted.size : baseSize;
  useLayoutEffect(() => {
    const el = nameRef.current;
    if (!el) return;
    let alive = true;
    // Haqiqiy kenglikni oʻlchab (shrift yuklangach ham), sigʻmasa kichraytiramiz
    const fit = () => {
      if (!alive) return;
      // DOM ga tegmaymiz (React bilan nomuvofiqlik boʻlmasin): kenglik shrift oʻlchamiga mutanosib
      const cur = parseFloat(el.getAttribute('font-size') ?? '') || baseSize;
      const w = el.getComputedTextLength() * (baseSize / cur);
      setFitted({ key: name, size: w > TEXT_W ? Math.max(20, baseSize * (TEXT_W / w) * 0.98) : baseSize });
    };
    fit();
    // fonts.ready shrift hali soʻralmagan boʻlsa erta tugaydi — Unbounded'ni aniq yuklab, keyin qayta oʻlchaymiz
    document.fonts?.load(`700 ${baseSize}px Unbounded`, name).then(fit, () => {});
    document.fonts?.ready.then(fit);
    return () => { alive = false; };
  }, [baseSize, name]);

  const sentence = wrap(certSentence(cert), 62, 3);
  const qr = useMemo(() => qrPath(verifyUrl || 'https://chustitservis.uz/sertifikat'), [verifyUrl]);
  // Sertifikatdagi qisqa manzil: "chustit.uz/sertifikat/AJTC-35QC"
  const siteHost = (verifyUrl ? verifyUrl.replace(/^https?:\/\//, '').split('/')[0] : '') || 'chustitservis.uz';
  const signers = cert.signers.filter(s => s.name || s.role).slice(0, 2);

  const details = [
    { label: 'Berilgan sana', value: certDate(cert.issueDate) || '—' },
    cert.startDate ? { label: 'Taʼlim davri', value: `${certDate(cert.startDate).replace(/, \d{4}-yil$/, '')} — ${certDate(cert.issueDate).replace(/, \d{4}-yil$/, '')}` } : null,
    cert.grade ? { label: 'Natija', value: cert.grade } : null,
    // Soat asosiy matnda ham bor: joy qolsa (baho yoki davr yoʻq boʻlsa) bu yerda ham koʻrsatiladi
    cert.hours ? { label: 'Hajmi', value: `${cert.hours} akademik soat` } : null,
  ].filter(Boolean).slice(0, 3) as { label: string; value: string }[];

  const sideArch = archRow(0, CERT_H, 0, 22, 16);
  const bandArch = archRow(36, BAND_W - 36, 0, 7, 14);
  const lobeTransform = (i: number) => `rotate(${i * 90} 300 300) translate(300 300) scale(.74) translate(-300 -300)`;
  const sealR = 56;
  // Muhr — sarlavha qatorining oʻng tomonida (pastki qator imzo va QR uchun boʻsh qoladi)
  const sealCx = X1 - sealR - 4;
  const sealCy = 168;

  return (
    <svg className={className} viewBox={`0 0 ${CERT_W} ${CERT_H}`} xmlns="http://www.w3.org/2000/svg" role="img" aria-label={title ?? `Sertifikat: ${name}`}>
      <defs>
        <linearGradient id={`band${uid}`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={t.band} />
          <stop offset="1" stopColor={t.bandDeep} />
        </linearGradient>
        <radialGradient id={`glow${uid}`} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#fff" stopOpacity={t.bandInk === '#ffffff' ? 0.16 : 0.35} />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <path id={`ring${uid}`} d={`M ${sealCx} ${sealCy} m -${sealR - 13} 0 a ${sealR - 13} ${sealR - 13} 0 1 1 ${2 * (sealR - 13)} 0 a ${sealR - 13} ${sealR - 13} 0 1 1 -${2 * (sealR - 13)} 0`} />
      </defs>

      {/* Qogʻoz */}
      <rect width={CERT_W} height={CERT_H} fill={PAPER} />
      {/* Fondagi katta qalampir — yoʻnalish rangida, juda xira */}
      <g transform={`translate(${X0 + TEXT_W * 0.6} 455) rotate(-22) scale(2.1) translate(-300 -145)`} opacity="0.05">
        <path d={QALAMPIR} fill={t.accent} />
      </g>
      {/* Ichki ramka: kashta choki kabi uzuq chiziq */}
      <rect x={BAND_W + 22} y="22" width={CERT_W - BAND_W - 44} height={CERT_H - 44} rx="14" fill="none" stroke={t.accent} strokeOpacity=".22" strokeWidth="1.4" strokeDasharray="7 6" />

      {/* ---------- Chap tasma ---------- */}
      <rect width={BAND_W} height={CERT_H} fill={`url(#band${uid})`} />
      <rect width={BAND_W} height={CERT_H} fill={`url(#glow${uid})`} />
      {/* Tasma chetidagi mehrob ravoqlari */}
      <g transform={`translate(${BAND_W} 0) rotate(90) scale(1 -1)`} fill="none" stroke={t.bandInk} strokeOpacity=".35" strokeWidth="1.6">
        <path d={sideArch} />
      </g>
      <path d={`M${BAND_W - 1} 0V${CERT_H}`} stroke={t.gold} strokeWidth="3" />

      {/* Brend */}
      <g transform="translate(40 46)">
        <rect width="38" height="38" rx="9" fill={t.bandInk === '#ffffff' ? '#ffffff' : INK} />
        <g transform="translate(19 19) scale(.052) translate(-300 -300)" fill="none" stroke={t.bandInk === '#ffffff' ? t.band : '#ffffff'} strokeWidth="34">
          {[0, 1, 2, 3].map(i => <path key={i} d={QALAMPIR} transform={`rotate(${i * 90} 300 300) translate(300 300) scale(.78) translate(-300 -300)`} />)}
        </g>
        <circle cx="19" cy="19" r="2.2" fill={t.gold} />
        <text x="52" y="17" fill={t.bandInk} fontFamily="Unbounded, sans-serif" fontWeight="700" fontSize="15" letterSpacing=".3">Chust IT Servis</text>
        <text x="52" y="35" fill={t.bandInk} fillOpacity=".7" fontFamily="Onest, sans-serif" fontSize="11.5" letterSpacing=".4">IT taʼlim va raqamli yechimlar</text>
      </g>

      {/* Doʻppi: yoʻnalishning qalampiri yonib turadi */}
      <g transform={`translate(${BAND_W / 2 - 105} 232) scale(.35)`}>
        <rect x="24" y="24" width="552" height="552" rx="72" fill="#0a0d1c" />
        <rect x="52" y="52" width="496" height="496" rx="50" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="5" />
        <rect x="96" y="96" width="408" height="408" rx="26" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeDasharray="10 9" />
        {[0, 90, 180, 270].map(r => (
          <path key={r} d={archRow(92, 508, 100, 9, 30)} transform={`rotate(${r} 300 300)`} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="4" />
        ))}
        {[0, 1, 2, 3].map(i => {
          const on = i === t.lobe;
          return (
            <g key={i} transform={lobeTransform(i)} opacity={on ? 1 : 0.42}>
              <path d={QALAMPIR} fill={on ? t.lobeColor : '#fff'} />
              <path d={QALAMPIR_IN} fill="#0a0d1c" />
              <circle cx="300" cy="186" r="10" fill={on ? t.lobeColor : '#fff'} />
              <circle cx="318" cy="150" r="7" fill={on ? t.lobeColor : '#fff'} />
              <circle cx="287" cy="148" r="6" fill={on ? t.lobeColor : '#fff'} />
            </g>
          );
        })}
        <polygon points={star(300, 300, 34)} fill={t.lobeColor} />
        <circle cx="300" cy="300" r="9" fill="#0a0d1c" />
      </g>

      {/* Yoʻnalish */}
      <g fill={t.bandInk} textAnchor="middle">
        <text x={BAND_W / 2} y="498" fillOpacity=".65" fontFamily="Onest, sans-serif" fontSize="11.5" fontWeight="600" letterSpacing="3">YOʻNALISH</text>
        <text x={BAND_W / 2} y="528" fontFamily="Unbounded, sans-serif" fontWeight="700" fontSize={t.label.length > 16 ? 17 : 20}>{t.label}</text>
      </g>
      <g transform="translate(0 566)" fill="none" stroke={t.bandInk} strokeOpacity=".45" strokeWidth="1.4">
        <path d={bandArch} transform="scale(1 -1)" />
        <path d={`M36 0H${BAND_W - 36}`} />
      </g>

      {/* Tasma pastida: rasmiy maqom */}
      <g fill={t.bandInk} fontFamily="Onest, sans-serif">
        <text x="40" y={CERT_H - 74} fontSize="11" fontWeight="600" fillOpacity=".65" letterSpacing="2">RASMIY MAQOM</text>
        <text x="40" y={CERT_H - 52} fontSize="13.5" fontWeight="600">IT Park rezidenti · №3170</text>
        <text x="40" y={CERT_H - 34} fontSize="12" fillOpacity=".7">STIR 311 381 787 · Chust, Namangan</text>
      </g>

      {/* ---------- Asosiy matn ---------- */}
      <g fontFamily="Onest, sans-serif">
        <text x={X0} y="82" fill={MUTED} fontSize="12.5" fontWeight="600" letterSpacing="2.4">{t.label.toUpperCase()} · {type.label.toUpperCase()}</text>
        <text x={X1} y="82" textAnchor="end" fill={INK} fontSize="13" fontWeight="600" letterSpacing=".6" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {cert.number ? `№ ${cert.number}` : '№ —'}
        </text>
      </g>

      <text x={X0 - 3} y="172" fill={INK} fontFamily="Unbounded, sans-serif" fontWeight="800" fontSize="66" letterSpacing="3">SERTIFIKAT</text>
      <text x={X0} y="210" fill={t.accent} fontFamily="Onest, sans-serif" fontSize="20" fontWeight="500">{type.subtitle}</text>

      <text x={X0} y="276" fill={MUTED} fontFamily="Onest, sans-serif" fontSize="12.5" fontWeight="600" letterSpacing="2.6">USHBU SERTIFIKAT EGASI</text>
      <text ref={nameRef} x={X0 - 2} y={346} fill={INK} fontFamily="Unbounded, sans-serif" fontWeight="700" fontSize={nameSize.toFixed(1)} letterSpacing="-.5">{name}</text>
      {/* Ism ostida kashta choki */}
      <g>
        <path d={`M${X0} 372H${X1}`} stroke={t.accent} strokeWidth="2" strokeDasharray="10 7" strokeLinecap="round" />
        <polygon points={star(X1 + 2, 372, 7)} fill={t.gold} />
      </g>

      <g fill={INK} fillOpacity=".86" fontFamily="Onest, sans-serif" fontSize="20.5">
        {sentence.map((line, i) => <text key={i} x={X0} y={420 + i * 31}>{line}</text>)}
      </g>

      {/* Tafsilotlar */}
      <g fontFamily="Onest, sans-serif">
        {details.map((d, i) => {
          const x = X0 + i * (TEXT_W / 3);
          return (
            <g key={d.label}>
              {i > 0 && <path d={`M${x - 22} 518V560`} stroke={INK} strokeOpacity=".12" />}
              <text x={x} y="530" fill={MUTED} fontSize="11.5" fontWeight="600" letterSpacing="2">{d.label.toUpperCase()}</text>
              <text x={x} y="555" fill={INK} fontFamily="Unbounded, sans-serif" fontWeight="600" fontSize="15">{d.value}</text>
            </g>
          );
        })}
      </g>

      {/* Imzolar */}
      <g fontFamily="Onest, sans-serif">
        {signers.map((s, i) => {
          const x = X0 + i * 206;
          return (
            <g key={i}>
              <path d={`M${x} 690H${x + 176}`} stroke={INK} strokeOpacity=".55" strokeWidth="1.2" />
              <text x={x} y="712" fill={INK} fontSize={s.name.length > 24 ? 12.5 : s.name.length > 20 ? 13.5 : 15} fontWeight="600">{s.name || ' '}</text>
              <text x={x} y="731" fill={MUTED} fontSize="12.5">{s.role}</text>
            </g>
          );
        })}
      </g>

      {/* Muhr */}
      <g>
        <circle cx={sealCx} cy={sealCy} r={sealR} fill="none" stroke={t.gold} strokeWidth="2.5" />
        <circle cx={sealCx} cy={sealCy} r={sealR - 6} fill="none" stroke={t.gold} strokeWidth="1" strokeDasharray="3 3" />
        <text fill={t.gold} fontFamily="Unbounded, sans-serif" fontWeight="700" fontSize="7.4" letterSpacing="1.6">
          <textPath href={`#ring${uid}`}>CHUST IT SERVIS · SERTIFIKAT · {cert.issueDate.slice(0, 4)} ·</textPath>
        </text>
        <polygon points={star(sealCx, sealCy, 22)} fill={t.gold} />
        <g transform={`translate(${sealCx} ${sealCy}) scale(.028) translate(-300 -300)`} fill="none" stroke={t.gold === INK ? '#fff' : INK} strokeWidth="60">
          {[0, 1, 2, 3].map(i => <path key={i} d={QALAMPIR} transform={`rotate(${i * 90} 300 300) translate(300 300) scale(.78) translate(-300 -300)`} />)}
        </g>
      </g>

      {/* QR va tekshirish */}
      <g transform={`translate(${X1 - 112} 590)`}>
        <rect x="-8" y="-8" width="128" height="128" rx="10" fill="#fff" stroke={INK} strokeOpacity=".1" />
        <g transform={`scale(${112 / qr.n})`} fill={INK} opacity={verifyUrl ? 1 : 0.25}>
          <path d={qr.d} />
        </g>
      </g>
      <g fontFamily="Onest, sans-serif" textAnchor="end">
        <text x={X1 - 136} y="660" fill={INK} fontSize="12.5" fontWeight="600">Haqiqiyligini tekshiring</text>
        <text x={X1 - 136} y="678" fill={MUTED} fontSize="11.5">QR-kodni skanerlang yoki oching:</text>
        <text x={X1 - 136} y="694" fill={MUTED} fontSize="11.5">{siteHost}/sertifikat/</text>
        <text x={X1 - 136} y="714" fill={INK} fontSize="13" fontWeight="700" letterSpacing="1.2">{cert.code || '— — —'}</text>
      </g>

      {/* Bekor qilingan sertifikat */}
      {cert.status === 'revoked' && (
        <g transform={`rotate(-14 ${CERT_W / 2 + 120} ${CERT_H / 2})`}>
          <rect x={CERT_W / 2 - 180} y={CERT_H / 2 - 44} width="600" height="88" rx="12" fill="#fff" fillOpacity=".85" stroke="#c02640" strokeWidth="5" />
          <text x={CERT_W / 2 + 120} y={CERT_H / 2 + 16} textAnchor="middle" fill="#c02640" fontFamily="Unbounded, sans-serif" fontWeight="800" fontSize="44" letterSpacing="4">BEKOR QILINGAN</text>
        </g>
      )}
    </svg>
  );
}
