import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { Card } from '../../components/Card';
import type { DataBundle, ObjectiveGroup } from '../../data/types';
import { prefersReducedMotion } from '../../lib/cards/assets';
import { extraRewards, groupRewardCard, missingRequired, progressCount, type ObjectivesDone } from '../../lib/objectives/objectives';
import { usePlayerSheet } from '../players/usePlayerSheet';
import { RewardList } from '../sbcs/RewardList';
import { TaskPanel } from './TaskPanel';
import { useT } from '../../lib/i18n/useT';

const HERO_CARD_WIDTH = 104;

interface Props {
  group: ObjectiveGroup;
  data: DataBundle;
  done: ObjectivesDone;
  onToggle: (groupId: string, taskId: number) => void;
}

/** One group: reward card, group rewards, progress and one panel per objective. */
export function ObjectiveDetail({ group, data, done, onToggle }: Props) {
  const t = useT();
  const ref = useRef<HTMLElement>(null);
  const sheet = usePlayerSheet(data);
  const card = groupRewardCard(group, data.byId);
  const count = progressCount(group, done);
  const requiredLeft = missingRequired(group, done);
  const marked = done[group.id] ?? [];

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return undefined;
    const tween = gsap.fromTo(el, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'all' });
    return () => { tween.kill(); };
  }, []);

  return (
    <article ref={ref} className="sbc-detail" aria-labelledby="obj-title" {...sheet.bind}>
      <header className="sbc-hero obj-hero panel">
        {card && <Card player={card} style={data.cardStyles[card.cardBg]} width={HERO_CARD_WIDTH} interactive={false} onClick={sheet.open} />}
        <div className="sbc-hero-text obj-hero-text">
          <p className="sbc-crumb">{group.categoryName}</p>
          <h2 id="obj-title" className="sbc-title">{group.name}</h2>
          <p className="sbc-desc">
            {t('objectives.completeN', { needed: group.needed, total: group.tasks.length })}
          </p>
          <div className="obj-progress">
            <span className="obj-bar" aria-hidden="true"><span style={{ width: `${Math.min(100, (count / group.needed) * 100)}%` }} /></span>
            <b>{t('objectives.progress', { count, needed: group.needed })}</b>
          </div>
          {requiredLeft > 0 && <p className="obj-required-left">{t.n('objectives.requiredLeft', requiredLeft)}</p>}
        </div>
      </header>
      <div className="sbc-body">
        <ul className="obj-tasks" aria-label={t('objectives.tasksLabel')}>
          {group.tasks.map((task) => (
            <TaskPanel key={task.id} task={task} done={marked.includes(task.id)} data={data} onToggle={() => onToggle(group.id, task.id)} />
          ))}
        </ul>
        <aside className="sbc-aside">
          <RewardList
            title={t('objectives.groupRewards')} rewards={[...group.rewards.filter((r) => r.type === 'card'), ...extraRewards(group)]} data={data}
            note={t('objectives.groupRewardsNote', { n: group.needed })} onOpenCard={sheet.open}
          />
        </aside>
      </div>
      {sheet.sheet}
    </article>
  );
}
