import { SalaryAccountDetails } from '../SalaryAccountDetails';
import { ModalShell } from './ModalShell';

interface AccountDetailsModalProps {
  open?: boolean;
  accountKey?: string;
  onClose: () => void;
}

export function AccountDetailsModal({
  open = true,
  accountKey,
  onClose,
}: AccountDetailsModalProps) {
  return (
    <ModalShell open={open} onClose={onClose} title="Salary Account" maxWidthClass="max-w-lg">
      {open && <SalaryAccountDetails key={accountKey} onNavigate={onClose} />}
    </ModalShell>
  );
}
