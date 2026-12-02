import type { MessageParams, MessageTree } from './types';

/** The text at the dotted `path` of `tree`, or undefined when the path does not end on a text. */
export function lookup(tree: MessageTree, path: string): string | undefined {
  let node: string | MessageTree | undefined = tree;
  for (const part of path.split('.')) {
    if (typeof node !== 'object' || node === null || !Object.hasOwn(node, part)) return undefined;
    node = node[part];
  }
  return typeof node === 'string' ? node : undefined;
}

const PLACEHOLDER = /\{(\w+)\}/g;

/** Replaces each `{name}` with its value; a placeholder without a value is left as it is (visible, never "undefined"). */
export function interpolate(text: string, params?: MessageParams): string {
  if (!params) return text;
  return text.replace(PLACEHOLDER, (whole, name: string) => (Object.hasOwn(params, name) ? String(params[name]) : whole));
}

/** The placeholder names a text uses, sorted and without repeats (for the es/en parity checks). */
export function placeholdersOf(text: string): string[] {
  return [...new Set([...text.matchAll(PLACEHOLDER)].map((m) => m[1]))].sort();
}

/** Every dotted path to a text of `tree`. */
export function leafPaths(tree: MessageTree, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}${key}`] : leafPaths(value, `${prefix}${key}.`));
}

/**
 * The text of `path` in `primary`, else in `fallback` (the source language), else the path itself, with its
 * placeholders filled in. The fallbacks only matter for a path built at run time: the types catch the static ones.
 */
export function translate(primary: MessageTree, fallback: MessageTree, path: string, params?: MessageParams): string {
  return interpolate(lookup(primary, path) ?? lookup(fallback, path) ?? path, params);
}
