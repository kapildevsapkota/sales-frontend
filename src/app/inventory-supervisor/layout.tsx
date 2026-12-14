import { SupervisorLayout } from "@/components/supervisors/SupervisorLayout";
import { Role } from "@/contexts/AuthContext";
export default function Layout({ children }: { children: React.ReactNode }) { return <SupervisorLayout role={Role.InventorySupervisor} title="Inventory Supervisor">{children}</SupervisorLayout>; }
