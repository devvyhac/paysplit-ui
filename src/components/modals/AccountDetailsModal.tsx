import { SalaryAccountDetails } from '../SalaryAccountDetails';
import { ModalShell } from './ModalShell';

export function AccountDetailsModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalShell open onClose={onClose} title="Salary Account">
      <SalaryAccountDetails onNavigate={onClose} />
    </ModalShell>
  );
}
