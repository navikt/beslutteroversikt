import { lagSettBrukerIKontekstFetchInfo } from '../rest/api';
import useFetch from '../rest/use-fetch';
import { hasFailed } from '../rest/utils';
import env from '../utils/environment';

export const useNavigerTilVedtaksutkast = () => {
	const settBrukerIKontekst = useFetch<void, string>(lagSettBrukerIKontekstFetchInfo);

	const naviger = (fnr: string, apne?: (url: string) => void) => {
		settBrukerIKontekst.fetch(fnr, state => {
			if (hasFailed(state)) {
				return;
			}

			const { hostname } = window.location;
			const basePath = hostname.includes('ansatt.dev.nav.no')
				? 'https://veilarbpersonflate.ansatt.dev.nav.no'
				: env.isDevelopment || env.isLocal
					? 'https://veilarbpersonflate.intern.dev.nav.no'
					: 'https://veilarbpersonflate.intern.nav.no';
			const url = `${basePath}/vedtaksstotte/utkast`;

			if (apne) {
				apne(url);
			} else {
				window.location.href = url;
			}
		});
	};

	return {
		naviger,
		status: settBrukerIKontekst.status,
		harFeilet: hasFailed(settBrukerIKontekst),
		reset: settBrukerIKontekst.reset
	};
};
