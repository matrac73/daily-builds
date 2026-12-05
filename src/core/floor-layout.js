/** How many tokens a lane shows before collapsing the rest into "+N". */
export const MAX_VISIBLE = 12;

const customer = (id) => ({ key: `customer-${id}`, kind: 'customer', label: String(id) });
const order = (number) => ({ key: `order-${number}`, kind: 'order', label: `#${number}` });

const lane = (tokens) => ({
  tokens: tokens.slice(0, MAX_VISIBLE),
  overflow: Math.max(0, tokens.length - MAX_VISIBLE),
});

/**
 * Maps a restaurant snapshot to the tokens each lane of the floor displays.
 * Token keys are stable while a customer or an order moves between lanes,
 * which is what lets the view animate the move.
 */
export function layoutFloor(snapshot) {
  const { orderDesk, cooking, delivering, pickup } = snapshot;
  return {
    orderLine: lane(snapshot.orderLine.map(customer)),
    desk: lane(orderDesk ? [customer(orderDesk.customerId), order(orderDesk.orderNumber)] : []),
    grill: lane(cooking === null ? [] : [order(cooking)]),
    kitchenQueue: lane(snapshot.kitchenQueue.map(order)),
    server: lane([...(delivering === null ? [] : [delivering]), ...snapshot.pass].map(order)),
    counter: lane(pickup === null ? [] : [order(pickup)]),
    servingLine: lane(snapshot.servingLine.map((waiting) => customer(waiting.customerId))),
    dining: lane(snapshot.recentDiners.map(customer)),
  };
}
