/** The main member heads the family. The others keep their order. */
export const mainFirst = <T extends { type: 'MAIN' | 'AFFILIATE' }>(people: T[]): T[] =>
  people.toSorted((a, b) => Number(b.type === 'MAIN') - Number(a.type === 'MAIN'));
