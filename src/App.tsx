import { useEffect, useState } from 'react';
import { t } from './i18n';
import { initStore, useAppState } from './state/store';
import { DialogHost } from './ui/components/Dialogs';
import { TabBar } from './ui/components/TabBar';
import { UpdateBanner } from './ui/components/UpdateBanner';
import { Header } from './ui/components/Header';
import { currentPath, lastTabPath, parseRoute, rememberTabPath, tabOf, useRoute, type Route, type TabId } from './ui/router';
import { SettingsScreen } from './ui/screens/SettingsScreen';
import { CategoryManager } from './ui/screens/CategoryManager';
import { ColorManager } from './ui/screens/ColorManager';
import { AddFlow } from './ui/screens/AddFlow';
import { CollectionTab } from './ui/screens/CollectionTab';
import { DataSection } from './ui/screens/DataSection';

const TABS: TabId[] = ['collection', 'add', 'dice', 'settings'];

function Placeholder({ title }: { title: string }) {
  return (
    <div className="screen">
      <Header title={title} />
      <div className="scroll">
        <p className="empty">{t.placeholder.comingSoon}</p>
      </div>
    </div>
  );
}

function SettingsTab({ route }: { route: Route }) {
  const [, section, id] = route.parts;
  if (section === 'categories') return <CategoryManager key={id ?? 'root'} categoryId={id ?? null} />;
  if (section === 'colors') return <ColorManager />;
  return <SettingsScreen dataSection={<DataSection />} />;
}

function TabContent({ tab, route }: { tab: TabId; route: Route }) {
  switch (tab) {
    case 'collection':
      return <CollectionTab parts={route.parts} />;
    case 'add':
      return <AddFlow />;
    case 'dice':
      return <Placeholder title={t.tabs.dice} />;
    case 'settings':
      return <SettingsTab route={route} />;
  }
}

export function App() {
  const route = useRoute();
  const active = tabOf(route.parts);
  const { status, error } = useAppState();
  // Tabs stay mounted once visited, so each keeps its state (scroll position, capture progress …).
  const [visited, setVisited] = useState<Set<TabId>>(() => new Set([active]));

  useEffect(() => {
    void initStore();
  }, []);

  useEffect(() => {
    rememberTabPath(active, currentPath());
    setVisited((v) => (v.has(active) ? v : new Set([...v, active])));
  }, [active, route.parts.join('/'), route.params.toString()]);

  if (status !== 'ready') {
    return (
      <div className="app">
        <div className="screen" style={{ alignItems: 'center', justifyContent: 'center' }}>
          {status === 'loading' ? <div className="spinner" /> : <p className="empty">{t.errors.storage}{'\n'}{error}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <UpdateBanner />
      {TABS.filter((tab) => tab === active || visited.has(tab)).map((tab) => (
        <div key={tab} className="tab-area" hidden={tab !== active}>
          <TabContent tab={tab} route={tab === active ? route : parseRoute('#/' + lastTabPath(tab))} />
        </div>
      ))}
      <TabBar active={active} />
      <DialogHost />
    </div>
  );
}
