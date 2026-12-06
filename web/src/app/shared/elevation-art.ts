import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { prng } from '../core/seed';
import type { PropertyType } from '../core/models';

/**
 * Flat architectural elevation drawn per listing (type + seed), in the stone palette.
 * Stands in for photography the brokerage has not uploaded yet.
 */
const SKIES = ['#cfd6cb', '#d9cfc2', '#c9d3d6', '#ddd6c8', '#c7cfbf', '#d6cbbf'];
const SKIES_DARK = ['#2d3529', '#3a332b', '#29323a', '#36322a', '#2b3326', '#3a3029'];
const WALLS = ['#f1ece4', '#e8dfd2', '#ece6dc', '#f4efe8', '#e3d9cb'];
const ACCENTS = ['#4f5e48', '#8a6a4b', '#5d6f78', '#7a5b45', '#3f4a3a'];

export function elevationSvg(type: PropertyType, seed: number, dark = false): string {
  const r = prng(seed + 7);
  const pick = <T>(a: T[]) => a[Math.floor(r() * a.length)];
  const sky = pick(dark ? SKIES_DARK : SKIES);
  const wall = pick(WALLS);
  const shade = '#d3c8b8';
  const acc = pick(ACCENTS);
  const glass = dark ? '#5c6d74' : '#7f9298';
  const ground = dark ? '#1f211d' : '#b9ad9c';
  const W = 400;
  const H = 260;
  const base = 222;
  const out: string[] = [`<rect width="${W}" height="${H}" fill="${sky}"/>`];
  // sun
  const sx = 60 + r() * 280;
  out.push(
    `<circle cx="${sx}" cy="${48 + r() * 20}" r="${18 + r() * 10}" fill="${dark ? '#a9a089' : '#f3eadb'}"/>`,
  );

  const palm = (x: number, h: number) => {
    const top = base - h;
    let s = `<path d="M${x} ${base}q3 ${-h / 2} -1 ${-h}" stroke="#6b5a45" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + r() * 0.4;
      const ex = x - 1 + Math.cos(a) * 26;
      const ey = top + Math.sin(a) * 12 + 6;
      s += `<path d="M${x - 1} ${top}Q${(x - 1 + ex) / 2} ${top - 14} ${ex} ${ey}" stroke="#56684a" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    }
    return s;
  };

  const windowsGrid = (
    x: number,
    y: number,
    w: number,
    h: number,
    cols: number,
    rows: number,
    balcony: boolean,
  ) => {
    let s = '';
    const gw = w / cols;
    const gh = h / rows;
    for (let c = 0; c < cols; c++) {
      for (let k = 0; k < rows; k++) {
        const wx = x + c * gw + gw * 0.22;
        const wy = y + k * gh + gh * 0.2;
        s += `<rect x="${wx}" y="${wy}" width="${gw * 0.56}" height="${gh * 0.58}" fill="${glass}"/>`;
        if (balcony && (c + k) % 2 === 0) {
          s += `<rect x="${wx - 4}" y="${wy + gh * 0.5}" width="${gw * 0.56 + 8}" height="${gh * 0.16}" fill="${acc}"/>`;
        }
      }
    }
    return s;
  };

  switch (type) {
    case 'villa':
    case 'townhouse': {
      const w = type === 'villa' ? 230 : 280;
      const x = (W - w) / 2 + (r() - 0.5) * 30;
      out.push(`<rect x="${x}" y="${base - 72}" width="${w}" height="72" fill="${wall}"/>`);
      out.push(
        `<rect x="${x + w * 0.35}" y="${base - 138}" width="${w * 0.65}" height="66" fill="${wall}"/>`,
      );
      out.push(
        `<rect x="${x + w * 0.35}" y="${base - 142}" width="${w * 0.65 + 10}" height="6" fill="${shade}"/>`,
      );
      out.push(
        `<rect x="${x - 6}" y="${base - 76}" width="${w * 0.4}" height="6" fill="${shade}"/>`,
      );
      out.push(windowsGrid(x + w * 0.4, base - 132, w * 0.56, 54, 3, 1, false));
      out.push(windowsGrid(x + 10, base - 62, w * 0.6, 50, 3, 1, false));
      out.push(
        `<rect x="${x + w * 0.74}" y="${base - 58}" width="${w * 0.14}" height="58" fill="${acc}"/>`,
      );
      for (let i = 0; i < 6; i++)
        out.push(
          `<rect x="${x + 4 + i * 12}" y="${base - 100}" width="4" height="28" fill="${acc}"/>`,
        );
      out.push(`<rect x="${x}" y="${base - 102}" width="76" height="4" fill="${acc}"/>`);
      if (type === 'townhouse')
        out.push(
          `<rect x="${x + w / 2 - 2}" y="${base - 138}" width="4" height="138" fill="${shade}"/>`,
        );
      out.push(palm(x - 30, 120 + r() * 30));
      if (r() > 0.4) out.push(palm(x + w + 34, 100 + r() * 30));
      break;
    }
    case 'chalet': {
      out.push(
        `<rect y="${base - 30}" width="${W}" height="30" fill="${dark ? '#355564' : '#8fb2bd'}"/>`,
      );
      const x = 70 + r() * 30;
      const w = 250;
      out.push(
        `<rect x="${x}" y="${base - 96}" width="${w}" height="96" fill="${dark ? '#e9e4da' : '#fbf8f2'}"/>`,
      );
      for (let i = 0; i < 4; i++) {
        const ax = x + 18 + i * 58;
        out.push(`<path d="M${ax} ${base}v-40a19 19 0 0 1 38 0v40z" fill="${glass}"/>`);
        out.push(`<path d="M${ax} ${base - 58}h38" stroke="${acc}" stroke-width="5"/>`);
      }
      out.push(`<rect x="${x - 8}" y="${base - 102}" width="${w + 16}" height="8" fill="${acc}"/>`);
      out.push(
        `<rect x="${x + 30}" y="${base - 134}" width="${w * 0.55}" height="32" fill="${dark ? '#e9e4da' : '#fbf8f2'}"/>`,
      );
      out.push(palm(x + w + 40, 130));
      break;
    }
    default: {
      // apartment, duplex, penthouse, office: a mid-rise block.
      const floors = type === 'office' ? 8 : 5 + Math.floor(r() * 3);
      const fh = 22;
      const w = 170 + r() * 50;
      const x = (W - w) / 2 + (r() - 0.5) * 60;
      const h = floors * fh;
      const top = base - h;
      out.push(`<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${wall}"/>`);
      if (type === 'office') {
        for (let f = 0; f < floors; f++)
          out.push(
            `<rect x="${x + 8}" y="${top + f * fh + 5}" width="${w - 16}" height="${fh - 9}" fill="${glass}"/>`,
          );
        out.push(
          `<rect x="${x + w * 0.68}" y="${top - 18}" width="${w * 0.32}" height="${h + 18}" fill="${acc}"/>`,
        );
      } else {
        out.push(windowsGrid(x + 6, top + 6, w - 12, h - 34, 4, floors - 1, true));
        out.push(
          `<rect x="${x + w / 2 - 14}" y="${base - 28}" width="28" height="28" fill="${acc}"/>`,
        );
      }
      if (type === 'penthouse' || type === 'duplex') {
        out.push(
          `<rect x="${x + w * 0.2}" y="${top - 30}" width="${w * 0.6}" height="30" fill="${wall}"/>`,
        );
        out.push(
          `<rect x="${x + w * 0.24}" y="${top - 24}" width="${w * 0.52}" height="18" fill="${glass}"/>`,
        );
        out.push(
          `<rect x="${x + w * 0.14}" y="${top - 34}" width="${w * 0.72}" height="5" fill="${acc}"/>`,
        );
      }
      out.push(`<rect x="${x - 6}" y="${top - 4}" width="${w + 12}" height="5" fill="${shade}"/>`);
      out.push(palm(x - 28, 90 + r() * 20));
      // neighbouring lower block for depth
      out.push(
        `<rect x="${x + w + 8}" y="${base - 70}" width="${W - x - w}" height="70" fill="${shade}" opacity=".7"/>`,
      );
    }
  }
  out.push(`<rect y="${base}" width="${W}" height="${H - base}" fill="${ground}"/>`);
  return out.join('');
}

@Component({
  selector: 'app-elevation',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span
    class="art"
    [attr.role]="label() ? 'img' : null"
    [attr.aria-label]="label() || null"
    [attr.aria-hidden]="label() ? null : 'true'"
    [innerHTML]="svg()"
  ></span>`,
  styles: `
    :host {
      display: block;
      overflow: hidden;
    }
    .art {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class ElevationArt {
  private readonly sanitizer = inject(DomSanitizer);
  readonly type = input.required<PropertyType>();
  readonly seed = input.required<number>();
  readonly dark = input(false);
  readonly label = input('');
  protected readonly svg = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(
      `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;display:block">${elevationSvg(this.type(), this.seed(), this.dark())}</svg>`,
    ),
  );
}
