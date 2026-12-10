import { useState } from 'react';
import { repository } from '../../data';
import { clearImageCache } from '../../images/imageCache';
import { t } from '../../i18n';
import { loadSampleData, removeSampleData } from '../../sample/sampleData';
import { mutate, reloadAll, useAppState } from '../../state/store';
import { alertDialog, confirmDialog, toast } from '../components/Dialogs';
import { Icon } from '../components/Icon';

const SAMPLE_COUNT = 60;

export function SampleDataRows() {
  const { items } = useAppState();
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const sampleCount = items.filter((i) => i.isSample).length;

  const load = async () => {
    setProgress([0, SAMPLE_COUNT]);
    try {
      await loadSampleData(repository, SAMPLE_COUNT, (done, total) => {
        setProgress([done, total]);
        if (done % 10 === 0) void reloadAll();
      });
      toast(t.sample.loaded);
    } catch (err) {
      await alertDialog({ title: t.errors.generic, message: String(err) });
    } finally {
      await reloadAll();
      setProgress(null);
    }
  };

  const remove = async () => {
    const ok = await confirmDialog({
      title: t.sample.removeTitle,
      message: t.sample.removeMessage(sampleCount),
      confirmLabel: t.common.delete,
      danger: true,
    });
    if (!ok) return;
    await mutate(() => removeSampleData(repository));
    clearImageCache();
    toast(t.sample.removed);
  };

  return (
    <>
      <button type="button" className="row" onClick={load} disabled={!!progress}>
        <Icon name="plus" className="chev" />
        <span className="grow">
          <div className="title">{progress ? t.sample.loading(progress[0], progress[1]) : t.sample.load}</div>
          {!progress && <div className="sub">{t.sample.loadHint}</div>}
        </span>
      </button>
      {sampleCount > 0 && !progress && (
        <button type="button" className="row" onClick={remove}>
          <Icon name="trash" className="chev" />
          <span className="grow title" style={{ color: 'var(--danger)' }}>
            {t.sample.remove(sampleCount)}
          </span>
        </button>
      )}
    </>
  );
}

export function DataSection() {
  return (
    <div className="list">
      <SampleDataRows />
    </div>
  );
}
