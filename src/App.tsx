import { TabBar, tabOf } from './ui/components/TabBar';
import { UpdateBanner } from './ui/components/UpdateBanner';
import { Header } from './ui/components/Header';
import { useRoute } from './ui/router';
import { t } from './i18n';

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

export function App() {
  const route = useRoute();
  const tab = tabOf(route.parts);

  return (
    <div className="app">
      <UpdateBanner />
      {tab === 'collection' && <Placeholder title={t.tabs.collection} />}
      {tab === 'add' && <Placeholder title={t.tabs.add} />}
      {tab === 'dice' && <Placeholder title={t.tabs.dice} />}
      {tab === 'settings' && <Placeholder title={t.tabs.settings} />}
      <TabBar />
    </div>
  );
}
