import { useEffect, useState } from 'react';
import { TabBar } from './components/TabBar';
import { DEVICES_MOCK } from './data/mock';
import { usePage } from './hooks/usePage';
import { AddPage } from './pages/AddPage';
import { LoginPage } from './pages/LoginPage';
import { FeedPage } from './pages/FeedPage';
import { GridPage } from './pages/GridPage';
import type { DeviceFilters, Page } from './types';

const PAGE_TITLES: Record<Page, string> = { feed: 'Лента', grid: 'Плитка', add: 'Добавление', login: 'Вход' };

const INITIAL_FILTERS: DeviceFilters = { meanMax: 35 };

function MockContent({ page }: { page: Page }) {
  const [selectedId, setSelectedId] = useState(DEVICES_MOCK[0].id);
  const [filters, setFilters] = useState<DeviceFilters>(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<DeviceFilters>(INITIAL_FILTERS);
  const devices = DEVICES_MOCK.filter((device) =>
    device.traffic_mean !== null && device.traffic_mean <= appliedFilters.meanMax);
  // Лента использует тот же порядок, что плитка; при пустой выборке доступен полный каталог.
  const feedDevices = devices.length ? devices : DEVICES_MOCK;
  const selectedIndex = Math.max(0, feedDevices.findIndex((device) => device.id === selectedId));

  if (page === 'add') return <AddPage />;
  if (page === 'login') return <LoginPage />;
  if (page === 'grid') return <GridPage devices={devices} filters={filters} onFiltersChange={setFilters}
    onApply={() => setAppliedFilters({ ...filters })} onSelect={setSelectedId} />;
  return <FeedPage device={feedDevices[selectedIndex]}
    onNext={() => setSelectedId(feedDevices[(selectedIndex + 1) % feedDevices.length].id)} />;
}

export function App() {
  const page = usePage();
  useEffect(() => {
    document.title = `${PAGE_TITLES[page]} — SMART TRAFFIC`;
    window.scrollTo(0, 0);
  }, [page]);

  return <div className="app">
    <main><MockContent page={page} /></main>
    <TabBar page={page} />
  </div>;
}
