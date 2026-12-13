import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { useLocation } from 'react-router';
import { useGo } from '../lib/transition';

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; activeMatch?: boolean };

/** Ichki havola: oddiy <a href>, bosilganda parda animatsiyasi bilan oʻtadi */
export function TLink({ to, activeMatch, onClick, className, children, ...rest }: Props) {
  const go = useGo();
  const { pathname } = useLocation();
  const active = activeMatch && (pathname === to || pathname.startsWith(to + '/'));

  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(to);
  };

  return (
    <a href={to} onClick={handle} className={className} aria-current={active ? 'page' : undefined} {...rest}>
      {children}
    </a>
  );
}
