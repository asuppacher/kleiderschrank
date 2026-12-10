import { useRef, useState } from 'react';
import { applyImport, buildExport, parseImport, type ExportResult } from '../../backup/exportImport';
import { repository } from '../../data';
import { clearImageCache } from '../../images/imageCache';
import { processImage } from '../../images/processImage';
import { t } from '../../i18n';
import { loadSampleData, removeSampleData } from '../../sample/sampleData';
import { mutate, reloadAll, useAppState } from '../../state/store';
import { alertDialog, confirmDialog, toast } from '../components/Dialogs';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';

const SAMPLE_COUNT = 60;

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString('de-DE', { maximumFractionDigits: 1 })} MB`;
}

function ProgressOverlay({ label, done, total }: { label: string; done: number; total: number }) {
  return (
    <div className="dialog-wrap">
      <div className="dialog">
        <h2>{label}</h2>
        <div className="progress" style={{ margin: '14px 0 10px' }}>
          <div style={{ width: total ? `${(done / total) * 100}%` : '5%' }} />
        </div>
        <p style={{ margin: 0, fontSize: 13 }}>{t.backup.keepOpen}</p>
      </div>
    </div>
  );
}

function saveByDownload(result: ExportResult) {
  const url = URL.createObjectURL(result.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = result.fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function ExportReady({ result, onClose }: { result: ExportResult; onClose: () => void }) {
  const file = new File([result.blob], result.fileName, { type: 'application/zip' });
  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });

  return (
    <Sheet title={t.backup.readyTitle} onClose={onClose}>
      <p className="hint" style={{ marginTop: 0 }}>
        {result.fileName}
        <br />
        {t.backup.readyInfo(result.itemCount, formatSize(result.blob.size))}
      </p>
      <div className="pad" style={{ display: 'grid', gap: 10, paddingBottom: 8 }}>
        {canShare && (
          <button
            type="button"
            className="btn primary block"
            onClick={async () => {
              try {
                await navigator.share({ files: [file], title: result.fileName });
              } catch (err) {
                if ((err as DOMException)?.name !== 'AbortError') saveByDownload(result);
              }
            }}
          >
            <Icon name="share" /> {t.backup.share}
          </button>
        )}
        <button type="button" className={'btn block' + (canShare ? '' : ' primary')} onClick={() => saveByDownload(result)}>
          <Icon name="download" /> {t.backup.download}
        </button>
        {canShare && <p className="hint" style={{ margin: '4px 0 0' }}>{t.backup.shareHint}</p>}
      </div>
    </Sheet>
  );
}

function BackupRows() {
  const { items } = useAppState();
  const [progress, setProgress] = useState<{ label: string; done: number; total: number } | null>(null);
  const [ready, setReady] = useState<ExportResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const runExport = async () => {
    setProgress({ label: t.backup.preparing, done: 0, total: 1 });
    try {
      const result = await buildExport(repository, __APP_VERSION__, (done, total) =>
        setProgress({ label: t.backup.preparing, done, total }),
      );
      setReady(result);
    } catch (err) {
      console.error(err);
      await alertDialog({ title: t.backup.exportFailed, message: err instanceof Error ? err.message : String(err) });
    } finally {
      setProgress(null);
    }
  };

  const runImport = async (file: File) => {
    setProgress({ label: t.backup.reading, done: 0, total: 0 });
    let parsed;
    try {
      parsed = await parseImport(file);
    } catch (err) {
      setProgress(null);
      await alertDialog({ title: t.backup.importFailed, message: err instanceof Error ? err.message : String(err) });
      return;
    }
    setProgress(null);
    const ok = await confirmDialog({
      title: t.backup.importTitle,
      message: t.backup.importMessage(parsed.data.items.length, parsed.data.categories.length, items.length),
      confirmLabel: t.backup.importConfirm,
      danger: true,
    });
    if (!ok) return;
    setProgress({ label: t.backup.importing, done: 0, total: parsed.data.items.length });
    try {
      await applyImport(
        repository,
        parsed,
        async (full) => (await processImage(full)).thumb,
        (done, total) => setProgress({ label: t.backup.importing, done, total }),
      );
      clearImageCache();
      toast(t.backup.imported(parsed.data.items.length));
    } catch (err) {
      console.error(err);
      await alertDialog({ title: t.backup.importFailed, message: err instanceof Error ? err.message : String(err) });
    } finally {
      await reloadAll();
      setProgress(null);
    }
  };

  return (
    <>
      <button type="button" className="row" onClick={runExport}>
        <Icon name="share" className="chev" />
        <span className="grow">
          <div className="title">{t.backup.export}</div>
          <div className="sub">{t.backup.exportHint}</div>
        </span>
      </button>
      <button type="button" className="row" onClick={() => inputRef.current?.click()}>
        <Icon name="download" className="chev" />
        <span className="grow">
          <div className="title">{t.backup.import}</div>
          <div className="sub">{t.backup.importHint}</div>
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".zip,application/zip,application/x-zip-compressed"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void runImport(f);
        }}
      />
      {progress && <ProgressOverlay {...progress} />}
      {ready && <ExportReady result={ready} onClose={() => setReady(null)} />}
    </>
  );
}

function SampleDataRows() {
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
    <>
      <div className="list">
        <BackupRows />
      </div>
      <div className="list" style={{ marginTop: 12 }}>
        <SampleDataRows />
      </div>
    </>
  );
}
