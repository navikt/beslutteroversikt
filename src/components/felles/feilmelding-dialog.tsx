import { ReactNode, RefObject } from 'react';
import { Button, Dialog } from '@navikt/ds-react';

interface Props {
	open: boolean;
	onClose: () => void;
	tittel: string;
	children: ReactNode;
	returnFocusTo?: RefObject<HTMLElement | null>;
}

export const FeilmeldingDialog = ({ open, onClose, tittel, children, returnFocusTo }: Props) => (
	<Dialog open={open} onOpenChange={nyApenTilstand => !nyApenTilstand && onClose()}>
		<Dialog.Popup returnFocusTo={returnFocusTo} role="alertdialog">
			<Dialog.Header>
				<Dialog.Title>{tittel}</Dialog.Title>
			</Dialog.Header>
			<Dialog.Body>{children}</Dialog.Body>
			<Dialog.Footer>
				<Dialog.CloseTrigger>
					<Button size="small">Lukk</Button>
				</Dialog.CloseTrigger>
			</Dialog.Footer>
		</Dialog.Popup>
	</Dialog>
);
