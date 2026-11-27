import { createFeedAdapter } from './feed.adapter';
import { createUnavailableAdapter } from './unavailable.adapter';

export const remoteOkAdapter = createFeedAdapter('remoteok');
export const weWorkRemotelyAdapter = createFeedAdapter('weworkremotely');
export const linkedInAdapter = createUnavailableAdapter('linkedin');
export const glintsAdapter = createUnavailableAdapter('glints');
export const indeedAdapter = createUnavailableAdapter('indeed');
export const wellfoundAdapter = createUnavailableAdapter('wellfound');
