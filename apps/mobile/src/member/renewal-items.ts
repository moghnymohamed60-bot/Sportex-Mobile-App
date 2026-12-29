/** Who is renewed with which plan, as text that fits in an address. */
export const formatItems = (items: { memberId: string; plan: { id: string } }[]) =>
  items.map(({ memberId, plan }) => `${memberId}:${plan.id}`).join(',');

export const parseItems = (text: string) =>
  text.split(',').flatMap((pair) => {
    const [memberId, planId] = pair.split(':');
    return memberId && planId ? [{ memberId, planId }] : [];
  });
