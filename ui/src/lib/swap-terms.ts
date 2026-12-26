type Participant = { index: string; username: string; hasAccepted: boolean };

export type Exchange = {
  initiator: Participant;
  target: Participant;
  middleman?: Participant;
  iam: "initiator" | "target" | "middleman";
};

// Each participant receives the next person's index in this order.
export function swapTerms({ initiator, target, middleman, iam }: Exchange) {
  const cycle = middleman ? [initiator, target, middleman] : [initiator, target];
  const position = iam === "initiator" ? 0 : iam === "target" ? 1 : 2;
  const viewer = cycle[position];
  const from = cycle[(position + 1) % cycle.length];
  const to = cycle[(position + cycle.length - 1) % cycle.length];
  const waiting = cycle.filter(person => !person.hasAccepted).map(person => person.username);
  return { viewer, from, to, waiting };
}
