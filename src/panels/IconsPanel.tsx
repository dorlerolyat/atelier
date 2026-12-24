import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { panelHeading, quietButton, textField } from '@/components/styles';
import { useEditor, useInsertArea } from '@/editor/store';
import { createSvg } from '@/model/factory';
import { notifyError } from '@/platform/notify';

type Icon = [name: string, words: string, body: string];

const PAGE = 120;
/** Shown before anything is typed. */
const POPULAR =
  'heart,star,sparkles,sun,moon,cloud,flower,leaf,tree palm,mountain,coffee,utensils,wine,cake,gift,party popper,camera,phone,mail,map pin,globe,calendar,clock,house,shopping bag,shopping cart,tag,badge check,check,x,plus,arrow right,arrow up right,chevron right,play,mic,headphones,book open,graduation cap,briefcase,rocket,lightbulb,trophy,flame,zap,shield check,lock,user,users,thumbs up,message circle,share 2,link,wifi,car,plane,dog,cat,paw print,baby,dumbbell,quote'.split(
    ',',
  );

const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

function search(icons: Icon[], query: string): Icon[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) {
    const byName = new Map(icons.map((i) => [i[0], i]));
    return POPULAR.map((name) => byName.get(name)).filter((icon) => icon !== undefined);
  }
  // Matches in the name come before matches in the search words.
  const rank = ([name, tags]: Icon) => {
    if (words.every((w) => name.split(' ').includes(w))) return 0;
    if (words.every((w) => name.includes(w))) return 1;
    return words.every((w) => name.includes(w) || ` ${tags}`.includes(` ${w}`)) ? 2 : 3;
  };
  return icons
    .map((icon) => ({ icon, r: rank(icon) }))
    .filter(({ r }) => r < 3)
    .sort((a, b) => a.r - b.r)
    .map(({ icon }) => icon);
}

export function IconsPanel() {
  const area = useInsertArea();
  const addElements = useEditor((s) => s.addElements);
  const [icons, setIcons] = useState<Icon[]>([]);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const wanted = useDeferredValue(query);
  const found = useMemo(() => search(icons, wanted), [icons, wanted]);

  useEffect(() => {
    import('@/generated/icons').then((m) => setIcons(m.ICONS), notifyError);
  }, []);

  if (!area) return null;

  return (
    <div className="flex h-full flex-col">
      <div className="p-4 pb-3">
        <input
          type="search"
          placeholder={`Search ${icons.length ? icons.length.toLocaleString() : ''} icons`}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(PAGE);
          }}
          className={textField}
        />
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <h3 className={panelHeading}>{wanted.trim() ? `${found.length} found` : 'Popular'}</h3>
        {icons.length > 0 && !found.length && (
          <p className="text-xs text-ink-300">No icon matches that. Try a simpler word.</p>
        )}
        <div className="grid grid-cols-5 gap-1.5">
          {found.slice(0, limit).map(([name, , body]) => (
            <button
              key={name}
              type="button"
              title={name}
              aria-label={`Add ${name} icon`}
              onClick={() => addElements([createSvg(area, svg(body), name, '#111111')])}
              className="flex aspect-square items-center justify-center rounded-lg text-ink-200 transition hover:bg-ink-800 hover:text-white [&>svg]:size-6"
              dangerouslySetInnerHTML={{ __html: svg(body) }}
            />
          ))}
        </div>
        {found.length > limit && (
          <button type="button" onClick={() => setLimit(limit + PAGE)} className={`${quietButton} mt-4 w-full`}>
            Show more
          </button>
        )}
      </div>
    </div>
  );
}
