/** Rejection reason used to unwind every pending wait when the simulation stops. */
export class SimulationStopped extends Error {
  constructor() {
    super('The simulation was stopped');
    this.name = 'SimulationStopped';
  }
}

/** Rejection handler that swallows a stop and lets real errors surface. */
export function ignoreStop(error) {
  if (!(error instanceof SimulationStopped)) throw error;
}

/**
 * Runs `step` over and over, starting each run once the promise of the
 * previous one fulfils. The loop ends quietly when the simulation stops.
 * Steps are not chained to each other, so a long run does not build up an
 * ever-growing promise chain.
 */
export function repeat(step) {
  const run = () => {
    step().then(run, ignoreStop);
  };
  run();
}
