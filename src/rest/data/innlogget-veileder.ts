export interface Enhet {
	enhetId: string;
	enhetNavn: string;
}

export interface BeslutteroversiktEnhetsvalgResponse {
	alleEnheter: Enhet[];
	enheterMedUtkast: Enhet[];
	valgteEnheter: Enhet[];
}

export interface LagreEnhetsvalgRequest {
	enheter: string[];
}

export interface InnloggetVeileder {
	fornavn: string;
	etternavn: string;
	navn: string;
	ident: string;
	enheter: Enhet[];
}
