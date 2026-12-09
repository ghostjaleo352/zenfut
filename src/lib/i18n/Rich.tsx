import { Fragment, type ReactNode } from 'react';
import { DICTIONARIES, formatNumber, type TKey, type TPluralKey } from './index';
import { lookup, interpolate } from './translate';
import { useT } from './useT';
import type { MessageParams } from './types';

const TAG = /<(b|strong|small|i)>(.*?)<\/\1>/g;
const ELEMENTS = { b: 'b', strong: 'strong', small: 'small', i: 'i' } as const;

/**
 * A text with inline emphasis: `<b>`, `<strong>`, `<small>` and `<i>` written in the dictionary become those elements.
 * The tags are split from the template before the {placeholders} are filled in, so values (names from the game data)
 * are always plain text, never markup.
 */
export function richNodes(template: string, params?: MessageParams): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  for (const m of template.matchAll(TAG)) {
    if (m.index > last) nodes.push(interpolate(template.slice(last, m.index), params));
    const Tag = ELEMENTS[m[1] as keyof typeof ELEMENTS];
    nodes.push(<Tag key={nodes.length}>{interpolate(m[2], params)}</Tag>);
    last = m.index + m[0].length;
  }
  if (last < template.length) nodes.push(interpolate(template.slice(last), params));
  return nodes;
}

type RichProps =
  | { k: TKey; params?: MessageParams; count?: undefined }
  | { k: TPluralKey; params?: MessageParams; count: number };

/**
 * `<Rich k="key" params={…} />`: the text of `key` in the current language, with its inline emphasis. With `count`,
 * `key` is a plural pair (like tn()) and `{n}` is the formatted count.
 */
export function Rich({ k, params, count }: RichProps) {
  const { locale } = useT();
  const path = count === undefined ? k : `${k}.${count === 1 ? 'one' : 'other'}`;
  const values = count === undefined ? params : { n: formatNumber(count, undefined, locale), ...params };
  const template = lookup(DICTIONARIES[locale], path) ?? lookup(DICTIONARIES.es, path) ?? path;
  return <Fragment>{richNodes(template, values)}</Fragment>;
}
