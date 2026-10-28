import { DELIVERY_VEHICLES, type DeliveryVehicle } from '@shared/constants';

import { Badge } from './ui';

// Motor kurye / araçla teslimat rozeti
export function VehicleBadge({ vehicle }: { vehicle: DeliveryVehicle | null | undefined }) {
  const v = vehicle ?? 'motor';
  return <Badge label={DELIVERY_VEHICLES[v]} tone={v === 'car' ? 'warning' : 'leaf'} icon={v === 'car' ? 'car-outline' : 'bicycle-outline'} />;
}
