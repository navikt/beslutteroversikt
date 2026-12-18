import type { ReactNode } from 'react';
import { Table } from '@navikt/ds-react';
import { OrderByField } from '../../../rest/api';

export const InfoRad = ({ children }: { children: ReactNode }) => {
	return (
		<Table.Row shadeOnHover={false}>
			<Table.DataCell colSpan={Object.values(OrderByField).length + 1}>{children}</Table.DataCell>
		</Table.Row>
	);
};
