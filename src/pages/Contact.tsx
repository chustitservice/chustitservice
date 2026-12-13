import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { budgets, contactChannels, deadlines, leadServices, studyTimes } from '../data/content';
import { useContent } from '../lib/content';
import { Faq, PageHero, usePageTitle } from '../components/shared';
import { DoppiMark, QALAMPIR } from '../components/motifs';
import { TLink } from '../components/TLink';
import { gsap, MOTION_OK } from '../lib/gsap';
import { scrollToId } from '../lib/scroll';

type LeadKey = (typeof leadServices)[number]['key'] | 'ish';
const SERVICES: { key: LeadKey; title: string; hint: string }[] = [
  ...leadServices,
  { key: 'ish', title: 'Jamoaga qoʻshilish', hint: 'Rezyume yuborish' },
];

// Soʻrov serverdagi /api/lead ga boradi, u esa Telegram botga yuboradi (server/lead.ts)
const ENDPOINT = (import.meta.env.VITE_FORM_ENDPOINT as string | undefined) || '/api/lead';

type Data = {
  service: LeadKey | '';
  course: string; studyTime: string; forWhom: string;
  company: string; budget: string; deadline: string;
  position: string; portfolio: string;
  msg: string;
  name: string; phone: string; channel: string; telegram: string;
  consent: boolean; website: string;
};

const EMPTY: Data = {
  service: '', course: '', studyTime: '', forWhom: 'Oʻzim uchun',
  company: '', budget: '', deadline: '', position: '', portfolio: '', msg: '',
  name: '', phone: '+998 ', channel: 'Qoʻngʻiroq', telegram: '', consent: false, website: '',
};

/** +998 90 123 45 67 koʻrinishiga keltiradi */
function formatPhone(v: string) {
  let d = v.replace(/\D/g, '');
  if (!d.startsWith('998')) d = '998' + d.replace(/^998?/, '');
  d = d.slice(0, 12);
  const p = [d.slice(0, 3), d.slice(3, 5), d.slice(5, 8), d.slice(8, 10), d.slice(10, 12)].filter(Boolean);
  return '+' + p.join(' ');
}

const STEPS = ['Yoʻnalish', 'Tafsilotlar', 'Aloqa'];

export default function Contact() {
  usePageTitle('Aloqa', 'Chust IT Servis bilan bogʻlaning: kursga yozilish, kiberxavfsizlik, dasturiy mahsulot yoki axborot tizimi buyurtmasi.');
  const [params] = useSearchParams();
  const { company, courses, faqProjects, socials } = useContent();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<Data>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Data, string>>>({});
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState('');
  const [done, setDone] = useState<{ ref: string } | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const formTop = useRef<HTMLDivElement>(null);

  // URL dan oldindan toʻldirish: /aloqa?xizmat=talim&kurs=...
  useEffect(() => {
    const s = params.get('xizmat') as LeadKey | null;
    const kurs = params.get('kurs');
    if (s && SERVICES.some(x => x.key === s)) {
      setData(d => ({ ...d, service: s, course: kurs ?? d.course }));
      setStep(1);
    }
  }, [params]);

  // Bosqich almashganda panel yonidan kirib keladi
  useLayoutEffect(() => {
    if (!panel.current || !window.matchMedia(MOTION_OK).matches) return;
    gsap.fromTo(panel.current, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: .45, ease: 'power3.out' });
  }, [step, done]);

  const set = <K extends keyof Data>(k: K, v: Data[K]) => {
    setData(d => ({ ...d, [k]: v }));
    if (errors[k]) setErrors(e => ({ ...e, [k]: undefined }));
  };

  const isProject = data.service === 'xavfsizlik' || data.service === 'dastur' || data.service === 'tizim';

  const validate = (s: number) => {
    const e: typeof errors = {};
    if (s === 0 && !data.service) e.service = 'Yoʻnalishni tanlang.';
    if (s === 1) {
      if (isProject && data.msg.trim().length < 10) e.msg = 'Vazifani bir-ikki gap bilan yozing — shunda aniq javob bera olamiz.';
      if (data.service === 'ish' && !data.position.trim()) e.position = 'Qaysi lavozimga murojaat qilayotganingizni yozing.';
    }
    if (s === 2) {
      if (!data.name.trim()) e.name = 'Ismingizni kiriting.';
      if (data.phone.replace(/\D/g, '').length !== 12) e.phone = 'Telefon raqamini toʻliq kiriting: +998 90 123 45 67.';
      if (!data.consent) e.consent = 'Davom etish uchun roziligingiz kerak.';
    }
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) requestAnimationFrame(() => (document.querySelector(`[data-field="${first}"]`) as HTMLElement | null)?.focus());
    return !first;
  };

  const next = () => {
    if (!validate(step)) return;
    setStep(s => Math.min(2, s + 1));
    scrollToId('brif');
  };
  const back = () => { setStep(s => Math.max(0, s - 1)); scrollToId('brif'); };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (step < 2) { next(); return; }
    if (!validate(2)) return;
    setSending(true);
    setServerError('');
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, page: window.location.pathname + window.location.search }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? 'Soʻrov yuborilmadi.');
      setDone({ ref: json.ref ?? '' });
      scrollToId('brif');
    } catch (err) {
      setServerError(`${(err as Error).message} Iltimos, qayta urinib koʻring yoki ${company.phone} raqamiga qoʻngʻiroq qiling.`);
    } finally {
      setSending(false);
    }
  };

  const reset = () => { setData(EMPTY); setStep(0); setDone(null); setErrors({}); };
  const serviceTitle = SERVICES.find(s => s.key === data.service)?.title;
  const channels = socials.filter(s => s.url);

  return (
    <>
      <PageHero
        title="Keling, tanishamiz"
        lead="Kursga yozilish, loyiha buyurtmasi yoki hamkorlik — vazifangizni yozing, bir ish kuni ichida mutaxassis bogʻlanadi."
        crumbs={[{ to: '/aloqa', label: 'Aloqa' }]}
      />

      <section className="contact-page">
        <aside className="cp-side" aria-label="Aloqa maʼlumotlari">
          <ul className="cp-channels">
            <li>
              <span className="cp-label">Telefon</span>
              <a href={company.phoneHref} className="cp-value">{company.phone}</a>
              <span className="cp-note">{company.hours}</span>
            </li>
            <li>
              <span className="cp-label">Elektron pochta</span>
              <a href={`mailto:${company.email}`} className="cp-value">{company.email}</a>
              <span className="cp-note">Rasmiy xatlar va hamkorlik takliflari</span>
            </li>
            <li>
              <span className="cp-label">Manzil</span>
              <span className="cp-value">{company.address}</span>
            </li>
            {channels.length > 0 && (
              <li>
                <span className="cp-label">Ijtimoiy tarmoqlar</span>
                <span className="cp-socials">
                  {channels.map(s => <a key={s.label} href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>)}
                </span>
              </li>
            )}
          </ul>
          <div className="cp-map">
            <iframe
              title="Chust IT Servis xaritada"
              loading="lazy"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              src={company.map.embed}
            />
            <a className="cp-map-link" target="_blank" rel="noopener noreferrer" href={company.map.link}>
              Google Maps'da ochish
            </a>
          </div>
        </aside>

        <div className="brief" id="brif" ref={formTop}>
          {done ? (
            <div className="brief-done" ref={panel} role="status">
              <DoppiMark className="done-mark" />
              <h2>Soʻrovingiz qabul qilindi</h2>
              {done.ref && <p className="done-ref">Soʻrov raqami: <strong>{done.ref}</strong></p>}
              <p>{data.name.split(' ')[0]}, bir ish kuni ichida {data.channel === 'Telegram' ? 'Telegram orqali yozamiz' : `${data.phone} raqamiga qoʻngʻiroq qilamiz`}.</p>
              <div className="done-actions">
                <button type="button" className="btn btn-ink" onClick={reset}>Yana soʻrov yuborish</button>
                <TLink to="/" className="btn btn-ghost-ink">Bosh sahifaga</TLink>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <ol className="stepper" aria-label="Forma bosqichlari">
                {STEPS.map((s, i) => (
                  <li key={s} className={i === step ? 'is-current' : i < step ? 'is-done' : undefined} aria-current={i === step ? 'step' : undefined}>
                    <span className="stepper-n">{i + 1}</span>
                    <span className="stepper-t">{s}</span>
                  </li>
                ))}
              </ol>

              <div className="brief-panel" ref={panel}>
                {step === 0 && (
                  <fieldset>
                    <legend>Sizni nima qiziqtiradi?</legend>
                    <div className="svc-pick" role="radiogroup" aria-invalid={!!errors.service}>
                      {SERVICES.map((s, i) => (
                        <label key={s.key} className={`pick${data.service === s.key ? ' is-on' : ''}`}>
                          <input type="radio" name="service" value={s.key} checked={data.service === s.key}
                            onChange={() => set('service', s.key)} data-field={i === 0 ? 'service' : undefined} />
                          <svg viewBox="205 25 190 240" aria-hidden="true"><path d={QALAMPIR} /></svg>
                          <span className="pick-title">{s.title}</span>
                          <span className="pick-hint">{s.hint}</span>
                        </label>
                      ))}
                    </div>
                    <FieldError msg={errors.service} />
                  </fieldset>
                )}

                {step === 1 && (
                  <fieldset>
                    <legend>{serviceTitle}: tafsilotlar</legend>

                    {data.service === 'talim' && (
                      <>
                        <Field label="Kurs">
                          <select value={data.course} onChange={e => set('course', e.target.value)}>
                            <option value="">Hali tanlamadim — maslahat kerak</option>
                            {courses.map(c => <option key={c.name}>{c.name}</option>)}
                          </select>
                        </Field>
                        <Chips label="Kim uchun" options={['Oʻzim uchun', 'Farzandim uchun', 'Xodimlarimiz uchun']} value={data.forWhom} onChange={v => set('forWhom', v)} />
                        <Chips label="Qulay vaqt" options={studyTimes} value={data.studyTime} onChange={v => set('studyTime', v)} optional />
                      </>
                    )}

                    {isProject && (
                      <>
                        <Field label="Tashkilot nomi" optional>
                          <input type="text" value={data.company} onChange={e => set('company', e.target.value)} autoComplete="organization" />
                        </Field>
                        <Chips label="Taxminiy budjet" options={budgets} value={data.budget} onChange={v => set('budget', v)} optional />
                        <Chips label="Muddat" options={deadlines} value={data.deadline} onChange={v => set('deadline', v)} optional />
                      </>
                    )}

                    {data.service === 'ish' && (
                      <>
                        <Field label="Lavozim" error={errors.position}>
                          <input type="text" value={data.position} data-field="position" placeholder="Masalan: Frontend dasturchi"
                            onChange={e => set('position', e.target.value)} aria-invalid={!!errors.position} />
                        </Field>
                        <Field label="Rezyume yoki portfolio havolasi" optional>
                          <input type="url" value={data.portfolio} placeholder="https://" onChange={e => set('portfolio', e.target.value)} />
                        </Field>
                      </>
                    )}

                    <Field
                      label={isProject ? 'Vazifani qisqacha yozing' : data.service === 'ish' ? 'Tajribangiz haqida' : 'Izoh'}
                      optional={!isProject}
                      error={errors.msg}
                    >
                      <textarea rows={4} value={data.msg} data-field="msg" maxLength={1500}
                        placeholder={isProject ? 'Nima qilish kerak, hozir qanday ishlaydi, nimani oʻzgartirmoqchisiz…' : ''}
                        onChange={e => set('msg', e.target.value)} aria-invalid={!!errors.msg} />
                    </Field>
                  </fieldset>
                )}

                {step === 2 && (
                  <fieldset>
                    <legend>Siz bilan qanday bogʻlanamiz?</legend>
                    <div className="field-row">
                      <Field label="Ismingiz" error={errors.name}>
                        <input type="text" value={data.name} data-field="name" autoComplete="name"
                          onChange={e => set('name', e.target.value)} aria-invalid={!!errors.name} />
                      </Field>
                      <Field label="Telefon raqamingiz" error={errors.phone}>
                        <input type="tel" value={data.phone} data-field="phone" autoComplete="tel" inputMode="tel"
                          onChange={e => set('phone', formatPhone(e.target.value))} aria-invalid={!!errors.phone} />
                      </Field>
                    </div>
                    <Chips label="Qanday bogʻlanaylik" options={[...contactChannels]} value={data.channel} onChange={v => set('channel', v)} />
                    {data.channel === 'Telegram' && (
                      <Field label="Telegram username" optional>
                        <input type="text" value={data.telegram} placeholder="@username" onChange={e => set('telegram', e.target.value)} />
                      </Field>
                    )}
                    <div className="hp" aria-hidden="true">
                      <label>Veb-sayt<input type="text" tabIndex={-1} autoComplete="off" value={data.website} onChange={e => set('website', e.target.value)} /></label>
                    </div>
                    <label className={`consent${errors.consent ? ' has-error' : ''}`}>
                      <input type="checkbox" checked={data.consent} data-field="consent" onChange={e => set('consent', e.target.checked)} />
                      <span>Shaxsiy maʼlumotlarim soʻrovga javob berish uchun qayta ishlanishiga roziman.</span>
                    </label>
                    <FieldError msg={errors.consent} />
                  </fieldset>
                )}
              </div>

              {serverError && <p className="form-status err" role="alert">{serverError}</p>}

              <div className="brief-nav">
                {step > 0 && <button type="button" className="btn btn-ghost-ink" onClick={back}>Orqaga</button>}
                <button type="submit" className="btn btn-saffron" disabled={sending}>
                  {step < 2 ? 'Davom etish' : sending ? 'Yuborilmoqda…' : 'Soʻrovni yuborish'}
                </button>
                <span className="brief-progress" aria-hidden="true">{step + 1} / {STEPS.length}</span>
              </div>
            </form>
          )}
        </div>
      </section>

      <section className="faq-section" aria-labelledby="cfaq">
        <h2 className="section-title" id="cfaq">Soʻrov yuborishdan oldin</h2>
        <Faq items={faqProjects} />
      </section>
    </>
  );
}

function FieldError({ msg }: { msg?: string }) {
  return msg ? <span className="field-err" role="alert">{msg}</span> : null;
}

function Field({ label, optional, error, children }: { label: string; optional?: boolean; error?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}{optional && <span className="field-opt">ixtiyoriy</span>}</span>
      {children}
      <FieldError msg={error} />
    </label>
  );
}

function Chips({ label, options, value, onChange, optional }: { label: string; options: readonly string[]; value: string; onChange: (v: string) => void; optional?: boolean }) {
  return (
    <div className="field" role="radiogroup" aria-label={label}>
      <span className="field-label">{label}{optional && <span className="field-opt">ixtiyoriy</span>}</span>
      <div className="chips">
        {options.map(o => (
          <button key={o} type="button" role="radio" aria-checked={value === o} className="chip"
            onClick={() => onChange(value === o && optional ? '' : o)}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
