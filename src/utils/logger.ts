import { APP_NAME } from './constants';
import { sendEventTilVedtaksstotte } from '../rest/api';
import env from './environment';

export interface FrontendEvent {
	name: string;
	fields?: Record<string, unknown>;
	tags?: Record<string, unknown>;
}

export const logMetrikk = (
	metrikkNavn: string,
	fields?: Record<string, unknown>,
	tags?: Record<string, unknown>
): void => {
	if (env.isLocal || env.isDevelopment) {
		// oxlint-disable-next-line no-console
		console.log('Event', metrikkNavn, 'Fields:', fields, 'Tags:', tags);
	} else {
		sendEventTilVedtaksstotte({ name: `${APP_NAME}.metrikker.${metrikkNavn}`, fields, tags });
	}
};
