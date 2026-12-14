import { SupervisorLayout } from "@/components/supervisors/SupervisorLayout";
import { Role } from "@/contexts/AuthContext";

export default function OrderSupervisorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SupervisorLayout role={Role.OrderSupervisor} title="Order Supervisor">
      {children}
    </SupervisorLayout>
  );
}
