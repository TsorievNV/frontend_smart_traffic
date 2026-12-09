import { DeviceCard } from '../components/DeviceCard';
import { DeviceFilter } from '../components/DeviceFilter';
import type { DeviceFilters, SmartDevice } from '../types';

interface Props {
  devices: readonly SmartDevice[];
  filters: DeviceFilters;
  onFiltersChange: (value: DeviceFilters) => void;
  onApply: () => void;
  onSelect: (id: number) => void;
}

export function GridPage({ devices, filters, onFiltersChange, onApply, onSelect }: Props) {
  return <section className="page grid-page" aria-label="Плитка устройств">
    <DeviceFilter value={filters} onChange={onFiltersChange} onApply={onApply} />
    <div className="cards-grid">
      {devices.length
        ? devices.map((device) => <DeviceCard key={device.id} device={device} onSelect={onSelect} />)
        : <p className="empty" role="status">Нет устройств</p>}
    </div>
  </section>;
}
