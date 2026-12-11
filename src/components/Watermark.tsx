'use client';
import { useEffect } from 'react';

export default function Watermark() {
  useEffect(() => {
    // Console attribution — deters silent cloning.
    //
    // These were commented out during the React 19 lint refactor to clear
    // console.log warnings. That was collateral damage: this component's entire
    // reason to exist is to print this banner, so commenting it out left a
    // component that rendered nothing and printed nothing while the file still
    // claimed to provide attribution. Because React fragments the argument
    // list, `%c` formatting cannot be preserved across a single call — each
    // line is emitted separately with its own directive.
    const headline = 'color: #7c3aed; font-size: 12px; font-weight: bold;';
    const detail = 'color: #71717a; font-size: 11px;';
    const lines: Array<[string, string]> = [
      ['%c◍ OrbitDesk — Modern Workplace Operations Lab', headline],
      ['%c© 2026 Devine Nyaenya Ngorwe — Proprietary flagship — All rights reserved', detail],
      ['%cSource-available Noncommercial — No competing use — See LICENSE file', detail],
      ['%cLive: https://orbitdesk-gamma.vercel.app • Portfolio: https://devine-nyaenya-portfolio.vercel.app', detail],
      ['%cCommercial licensing: devinenyaenya@gmail.com', detail],
    ];
    if (process.env.NODE_ENV === 'production') {
      for (const [text, style] of lines) console.log(text, style);
    }

    // Watermark in DOM for screenshot protection
    const el = document.createElement('div');
    el.setAttribute('data-orbitdesk-watermark', 'true');
    el.style.display = 'none';
    el.textContent = '© Devine Nyaenya • OrbitDesk • Proprietary • orbitdesk-gamma.vercel.app';
    document.body.appendChild(el);

    return () => {
      try { el.remove(); } catch {}
    };
  }, []);

  return null;
}

export function FooterWatermark() {
  return (
    <div className="flex items-center gap-2 text-[10px] text-zinc-600">
      <span className="hidden md:inline">© 2026 Devine Nyaenya</span>
      <span className="hidden md:inline w-px h-3 bg-zinc-800" />
      <span className="font-medium">OrbitDesk</span>
      <span className="w-px h-3 bg-zinc-800" />
      <span>Proprietary • Source-available</span>
    </div>
  );
}
