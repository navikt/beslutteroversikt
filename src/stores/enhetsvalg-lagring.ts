import type { LagreEnhetsvalgRequest } from '../rest/data/innlogget-veileder';

interface EnhetsvalgResultat {
	httpCode: number;
	error: unknown;
}

type Send = (request: LagreEnhetsvalgRequest, onFinished: (resultat: EnhetsvalgResultat) => void) => void;
type VedStart = (snapshot: string[]) => void;
type VedSlutt = (snapshot: string[], suksess: boolean) => void;

export const createEnhetsvalgLagring = (send: Send, vedStart: VedStart, vedSlutt: VedSlutt) => {
	let paagar = false;

	return {
		erPaagar: () => paagar,
		start: (enhetIder: string[]): boolean => {
			if (paagar) return false;

			paagar = true;
			const snapshot = [...enhetIder];
			let ferdig = false;
			const avslutt = (suksess: boolean) => {
				if (ferdig) return;
				ferdig = true;

				try {
					vedSlutt(snapshot, suksess);
				} finally {
					paagar = false;
				}
			};

			try {
				vedStart(snapshot);
				send({ enheter: [...snapshot] }, resultat =>
					avslutt(resultat.httpCode === 200 && resultat.error == null)
				);
			} catch {
				avslutt(false);
			}

			return true;
		}
	};
};
