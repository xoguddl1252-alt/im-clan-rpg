export function getElementMultiplier(atkElem, defElem) {
  if (atkElem === 'fire' && defElem === 'ice') return 1.3;
  if (atkElem === 'ice' && defElem === 'earth') return 1.3;
  if (atkElem === 'earth' && defElem === 'fire') return 1.3;
  if (atkElem === 'ice' && defElem === 'fire') return 0.8;
  if (atkElem === 'earth' && defElem === 'ice') return 0.8;
  if (atkElem === 'fire' && defElem === 'earth') return 0.8;
  return 1.0;
}

export function calculateDamage(attacker, target, skillMult = 1.0, skillElem = 'none') {
  const raw = attacker.atk * skillMult - target.def * 0.5;
  const isCrit = Math.random() < (attacker.crit || 0.1);
  const critMod = isCrit ? 1.5 : 1.0;
  const elemMod = getElementMultiplier(skillElem, target.element || 'none');
  return {
    damage: Math.max(1, Math.round(raw * elemMod * critMod)),
    isCrit
  };
}
