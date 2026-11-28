import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadAttack, techniqueUrl } from '../attack';
import { formatAttackMarkdown } from '../../utils/attackExport';
import { TechniqueChips } from '../../components/attack/TechniqueChips';

describe('ATT&CK dataset', () => {
  it('loads its version and a consistent, current Enterprise matrix', async () => {
    const dataset = await loadAttack();
    const tacticNames = new Set(dataset.tactics.map((tactic) => tactic.shortname));

    expect(dataset.attackVersion).toBe('20.1');
    expect(dataset.techniques.map((technique) => technique.id)).not.toContain('T1070.001');
    expect(dataset.tactics).toHaveLength(15);
    expect(dataset.techniques).toHaveLength(706);
    expect(dataset.tactics.map((tactic) => tactic.shortname)).toContain('stealth');
    expect(dataset.tactics.map((tactic) => tactic.shortname)).toContain('defense-impairment');
    expect(dataset.techniques.every((technique) => technique.tactics.every((tactic) => tacticNames.has(tactic)))).toBe(true);
  });

  it('renders an older saved technique as a linked ID when it is missing from the refreshed data', () => {
    const revokedId = 'T1070.001';
    const markup = renderToStaticMarkup(<TechniqueChips ids={[revokedId]} />);

    expect(markup).toContain(`href="${techniqueUrl(revokedId)}"`);
    expect(markup).toContain(revokedId);
    expect(JSON.stringify({ attackTechniques: [revokedId] })).toContain(revokedId);
    expect(formatAttackMarkdown([revokedId])).toContain(revokedId);
  });
});
