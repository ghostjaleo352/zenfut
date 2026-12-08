import type { SbcData } from '../../data/types';

/**
 * SBCs and SBC groups share first_seen.json with the cards (the same merge in every update path: local, package, daily
 * job), under prefixed keys that never clash with a card id: "sbcg:<group id>" and "sbc:<sbc id>".
 */
export const groupSeenKey = (id: number): string => `sbcg:${id}`;
export const sbcSeenKey = (id: number): string => `sbc:${id}`;

/** Every first_seen key of the SBC data: one per group and one per SBC (in groups and standalone). */
export function sbcSeenKeys(sbcs: SbcData): string[] {
  return [
    ...sbcs.groups.flatMap((g) => [groupSeenKey(g.id), ...g.sbcs.map((s) => sbcSeenKey(s.id))]),
    ...sbcs.standalone.map((s) => sbcSeenKey(s.id)),
  ];
}
