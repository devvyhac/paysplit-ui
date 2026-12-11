import { jsx as _jsx } from "react/jsx-runtime";
import { SalaryAccountDetails } from '../SalaryAccountDetails';
import { ModalShell } from './ModalShell';
export function AccountDetailsModal({ onClose }) {
    return (_jsx(ModalShell, { open: true, onClose: onClose, title: "Salary Account", children: _jsx(SalaryAccountDetails, { onNavigate: onClose }) }));
}
