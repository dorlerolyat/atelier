import { FabricObject } from 'fabric';
import type { LineCap, LineDash } from '@/model/doc';
import { padCache } from './ShapePath';

/** A straight line with optional ends, drawn across the middle of its box. */
export class LineObject extends FabricObject {
  static override type = 'AtelierLine';
  declare color: string;
  declare thickness: number;
  declare dash: LineDash;
  declare startCap: LineCap;
  declare endCap: LineCap;

  private get dashArray(): number[] {
    const t = this.thickness;
    if (this.dash === 'dashed') return [t * 3.5, t * 2.5];
    // Zero-length dashes with round ends draw as dots.
    return this.dash === 'dotted' ? [0.001, t * 2.2] : [];
  }

  /** The stroke stops inside an arrowhead so its square end never pokes through the tip. */
  private get span(): [number, number] {
    const trim = (cap: LineCap) => (cap === 'arrow' ? Math.min(this.thickness * 3, this.width / 2) : 0);
    return [-this.width / 2 + trim(this.startCap), this.width / 2 - trim(this.endCap)];
  }

  /** Path data for one end. `dir` is 1 for the right end, -1 for the left. */
  private capPath(cap: LineCap, dir: 1 | -1): string {
    const t = this.thickness;
    const tip = (dir * this.width) / 2;
    if (cap === 'arrow') return `M${tip} 0 L${tip - dir * t * 4} ${-t * 2} L${tip - dir * t * 4} ${t * 2} Z`;
    if (cap === 'dot') {
      const r = t * 1.8;
      const cx = tip - dir * r;
      return `M${cx - r} 0 A${r} ${r} 0 1 0 ${cx + r} 0 A${r} ${r} 0 1 0 ${cx - r} 0 Z`;
    }
    return '';
  }

  /** Round dots and thick strokes reach past the ends of the box. */
  override _getCacheCanvasDimensions() {
    return padCache(super._getCacheCanvasDimensions(), this.thickness);
  }

  override _render(ctx: CanvasRenderingContext2D): void {
    const [from, to] = this.span;
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = this.color;
    ctx.lineWidth = this.thickness;
    ctx.lineCap = this.dash === 'dotted' ? 'round' : 'butt';
    ctx.setLineDash(this.dashArray);
    ctx.beginPath();
    ctx.moveTo(from, 0);
    ctx.lineTo(to, 0);
    ctx.stroke();
    ctx.fill(new Path2D(`${this.capPath(this.startCap, -1)} ${this.capPath(this.endCap, 1)}`));
    ctx.restore();
  }

  override _toSVG(): string[] {
    const [from, to] = this.span;
    const dash = this.dashArray.length ? ` stroke-dasharray="${this.dashArray.join(' ')}"` : '';
    const cap = this.dash === 'dotted' ? 'round' : 'butt';
    const color = this.color.replace(/[^#\w(),.% -]/g, '');
    const caps = [this.capPath(this.startCap, -1), this.capPath(this.endCap, 1)].filter(Boolean);
    return [
      '<g ',
      'COMMON_PARTS',
      '>',
      `<line x1="${from}" y1="0" x2="${to}" y2="0" style="stroke: ${color}; stroke-width: ${this.thickness}; stroke-linecap: ${cap};"${dash}/>`,
      ...caps.map((d) => `<path d="${d}" style="stroke: none; fill: ${color};"/>`),
      '</g>\n',
    ];
  }
}
