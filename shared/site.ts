/**
 * Saytga beriladigan kontent shakli. Server bazadan, mijoz esa statik fayldan (zaxira) yigʻadi.
 */
import * as S from '../src/data/content';
import type { CaseStudy, Course, Direction, Doc, Member, Milestone, Stat } from '../src/data/content';

type Text = { title: string; text: string };
type QA = { q: string; a: string };

export type SiteContent = {
  company: {
    name: string; legal: string; address: string; phone: string; phoneHref: string;
    email: string; hours: string; map: { embed: string; link: string };
    stir: string; legalAddress: string;
  };
  socials: { label: string; url: string }[];
  hero: { title: string; lead: string };
  mission: string;
  directions: Direction[];
  principles: Text[];
  steps: Text[];
  sectors: string[];
  courses: Course[];
  teaching: Text[];
  faqProjects: QA[];
  faqAcademy: QA[];
  stats: Stat[];
  cases: CaseStudy[];
  leadership: Member[];
  team: Member[];
  values: Text[];
  milestones: Milestone[];
  documents: Doc[];
};

export type Settings = Record<string, string>;

export const phoneHref = (phone: string) => 'tel:' + phone.replace(/[^\d+]/g, '');

/** Statik fayldagi standart sozlamalar (bazaga birinchi yuklash uchun ham) */
export const defaultSettings: Settings = {
  name: S.company.name,
  legal: S.company.legal,
  address: S.company.address,
  phone: S.company.phone,
  email: S.company.email,
  hours: S.company.hours,
  stir: S.company.stir,
  legalAddress: S.company.legalAddress,
  heroTitle: S.hero.title,
  heroLead: S.hero.lead,
  mission: S.mission,
  mapEmbed: S.company.map.embed,
  mapLink: S.company.map.link,
  telegram: S.socials.find(s => s.label === 'Telegram')?.url ?? '',
  instagram: S.socials.find(s => s.label === 'Instagram')?.url ?? '',
  youtube: S.socials.find(s => s.label === 'YouTube')?.url ?? '',
  linkedin: S.socials.find(s => s.label === 'LinkedIn')?.url ?? '',
};

type Item = Record<string, unknown> & { demo?: boolean };

/** Statik fayldagi kolleksiyalar — bazaga birinchi yuklash uchun */
export const defaultCollections: Record<string, Item[]> = {
  directions: S.directions,
  principles: S.knifePrinciples,
  steps: S.steps,
  sectors: S.sectors.map(name => ({ name })),
  courses: S.courses,
  teaching: S.teaching,
  faq: [
    ...S.faqProjects.map(f => ({ ...f, group: 'projects' })),
    ...S.faqAcademy.map(f => ({ ...f, group: 'academy' })),
  ],
  stats: S.stats,
  cases: S.cases,
  members: [
    ...S.leadership.map(m => ({ ...m, group: 'leadership' })),
    ...S.team.map(m => ({ ...m, group: 'team' })),
  ],
  values: S.values,
  milestones: S.milestones,
  documents: S.documents,
};

/** Sozlamalar + kolleksiyalar → sayt kontenti */
export function buildSiteContent(settings: Settings, items: Record<string, Item[]>): SiteContent {
  const st = { ...defaultSettings, ...settings };
  const list = <T,>(key: string) => (items[key] ?? []) as unknown as T[];
  const socials = [
    { label: 'Telegram', url: st.telegram },
    { label: 'Instagram', url: st.instagram },
    { label: 'YouTube', url: st.youtube },
    { label: 'LinkedIn', url: st.linkedin },
  ].filter(s => s.url);
  const faq = list<QA & { group: string }>('faq');
  const members = list<Member & { group: string }>('members');

  return {
    company: {
      name: st.name, legal: st.legal, address: st.address, phone: st.phone, phoneHref: phoneHref(st.phone),
      email: st.email, hours: st.hours, map: { embed: st.mapEmbed, link: st.mapLink },
      stir: st.stir, legalAddress: st.legalAddress,
    },
    socials,
    hero: { title: st.heroTitle, lead: st.heroLead },
    mission: st.mission,
    directions: list<Direction>('directions'),
    principles: list<Text>('principles'),
    steps: list<Text>('steps'),
    sectors: list<{ name: string }>('sectors').map(s => s.name),
    courses: list<Course>('courses'),
    teaching: list<Text>('teaching'),
    faqProjects: faq.filter(f => f.group === 'projects'),
    faqAcademy: faq.filter(f => f.group === 'academy'),
    stats: list<Stat>('stats'),
    cases: list<CaseStudy>('cases'),
    leadership: members.filter(m => m.group === 'leadership'),
    team: members.filter(m => m.group === 'team'),
    values: list<Text>('values'),
    milestones: list<Milestone>('milestones'),
    documents: list<Doc>('documents'),
  };
}

/** Statik zaxira kontent. showDemo=false boʻlsa namunalar chiqarib tashlanadi */
export function staticSiteContent(showDemo: boolean): SiteContent {
  const items = Object.fromEntries(
    Object.entries(defaultCollections).map(([k, arr]) => [k, showDemo ? arr : arr.filter(i => !i.demo)]),
  );
  return buildSiteContent(defaultSettings, items);
}
