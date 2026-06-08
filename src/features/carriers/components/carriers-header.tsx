import { PageHeader } from '@/shared/components/page-header';
import { CarrierUnitModal, type CarrierModalOptions } from './carrier-unit-modal';

interface CarriersHeaderProps {
  options?: CarrierModalOptions;
}

export function CarriersHeader({ options }: CarriersHeaderProps) {
  return (
    <PageHeader
      title="Carriers"
      subtitle="Unidades, líneas y credenciales por proveedor"
      actions={<CarrierUnitModal options={options} />}
    />
  );
}
