import { TabBar, tabOf } from './ui/components/TabBar';
import { UpdateBanner } from './ui/components/UpdateBanner';
import { Header } from './ui/components/Header';
import { useRoute } from './ui/router';
import { t } from './i18n';
import { useEffect } from 'react';
import { initStore, useAppState } from './state/store';
import { DialogHost } from './ui/components/Dialogs';
import { SettingsScreen } from './ui/screens/SettingsScreen';
import { CategoryManager } from './ui/screens/CategoryManager';
import { ColorManager } from './ui/screens/ColorManager';
import type { Route } from './ui/router';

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
  return <SettingsScreen />;
}

export function App() {
  const route = useRoute();
  const tab = tabOf(route.parts);
  const { status, error } = useAppState();

  useEffect(() => {
    void initStore();
  }, []);

  if (status !== 'ready') {
    return (
      <div className="app">
        <div className="screen" style={{ alignItems: 'center', justifyContent: 'center' }}>
          {status === 'loading' ? <div className="spinner" /> : <p className="empty">{t.errors.storage}\n{error}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <UpdateBanner />
      {tab === 'collection' && <Placeholder title={t.tabs.collection} />}
      {tab === 'add' && <Placeholder title={t.tabs.add} />}
      {tab === 'dice' && <Placeholder title={t.tabs.dice} />}
      {tab === 'settings' && <SettingsTab route={route} />}
      <TabBar />
      <DialogHost />
    </div>
  );
}
