import { isAxiosError } from 'axios';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Button, Form } from 'react-bootstrap';

import { api, createDraft, getDraft } from '../api';
import type { DeviceDraft } from '../api';
import { DEFAULT_IMAGE, DEFAULT_VIDEO, DeviceImage } from '../components/DeviceMedia';

interface Props {
  withApi?: boolean;
  onPublished?: (id: number) => void;
}

function usePreview(file: File | null) {
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return file ? preview : null;
}

async function attachDefaultMedia(form: FormData, name: string, url: string, filename: string) {
  const file = form.get(name);
  if (file instanceof File && file.name) return;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Не удалось загрузить медиа по умолчанию');
  form.set(name, await response.blob(), filename);
}

export function AddPage({ withApi = false, onPublished }: Props) {
  const [allowed, setAllowed] = useState(false);
  const [draft, setDraft] = useState<DeviceDraft | null>(null);
  const [details, setDetails] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const imagePreview = usePreview(image);
  const videoPreview = usePreview(video);

  useEffect(() => {
    if (!withApi) return;
    const controller = new AbortController();
    getDraft(controller.signal).then((existing) => {
      if (controller.signal.aborted) return;
      setDraft(existing);
      setAllowed(true);
    }).catch((reason: unknown) => {
      if (controller.signal.aborted || (isAxiosError(reason) && reason.response?.status === 401)) return;
      setError('Не удалось загрузить форму добавления');
    });
    return () => controller.abort();
  }, [withApi]);

  function showDetails(value: boolean) {
    setError('');
    setDetails(value);
    window.scrollTo(0, 0);
  }

  function showError(reason: unknown, fallback: string) {
    if (isAxiosError(reason) && reason.response?.status === 401) {
      setAllowed(false);
      setError('Сессия истекла. Войди снова.');
      return;
    }
    setError(fallback);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!allowed || pending) return;
    if (!details) {
      showDetails(true);
      return;
    }

    const form = new FormData(event.currentTarget);
    setPending(true);
    setError('');
    try {
      await Promise.all([
        attachDefaultMedia(form, 'image', DEFAULT_IMAGE, 'default.jpg'),
        attachDefaultMedia(form, 'video', DEFAULT_VIDEO, 'default.mp4'),
      ]);
      setDraft(await createDraft(form));
      setImage(null);
      setVideo(null);
      showDetails(false);
    } catch (reason) {
      showError(reason, 'Не удалось сохранить черновик');
    } finally {
      setPending(false);
    }
  }

  async function finishDraft(action: 'publish' | 'delete') {
    if (!draft || !allowed || pending) return;
    setPending(true);
    setError('');
    try {
      if (action === 'publish') {
        await api.put(`/smart_devices/${draft.id}/publication`, {});
        onPublished?.(draft.id);
      } else {
        await api.delete(`/smart_devices/${draft.id}`);
      }
      setDraft(null);
    } catch (reason) {
      showError(reason, action === 'publish' ? 'Не удалось опубликовать черновик' : 'Не удалось удалить черновик');
    } finally {
      setPending(false);
    }
  }

  if (draft) return <section className="page add-page" aria-label="Черновик устройства">
    <section className="form-section">
      <h3 className="section-label">ЧЕРНОВИК</h3>
      <h2 className="h5">{draft.title}</h2>
      {draft.model && <p className="mb-2">{draft.model}</p>}
      <p className="mb-2">{draft.description}</p>
      <p className="draft-characteristics">E(X) · {draft.traffic_mean} ГБ D(X) · {draft.traffic_variance} ГБ²</p>
      <div className="draft-media"><DeviceImage key={draft.id} device={draft} /></div>
      <video className="draft-media mt-2" src={draft.video || DEFAULT_VIDEO} controls playsInline preload="metadata"
        poster={draft.image || DEFAULT_IMAGE} aria-label="Видео устройства" />
    </section>
    {error && <p className="hint" role="alert">{error}</p>}
    <Button className="btn-apply" variant="" type="button" disabled={!allowed || pending}
      onClick={() => void finishDraft('publish')}>Опубликовать</Button>
    <Button className="w-100 mt-2" variant="outline-secondary" type="button" disabled={!allowed || pending}
      onClick={() => void finishDraft('delete')}>Удалить черновик</Button>
  </section>;

  return <section className="page add-page" aria-label="Добавление устройства">
    <Form className="add-form" onSubmit={submit}>
      <fieldset disabled={!allowed || pending}>
        <div hidden={details}>
          <section className="form-section">
            <h3 className="section-label">МЕДИА</h3>
            <div className="upload-field">
              <span className="field-label" id="image-label">ИЗОБРАЖЕНИЕ УСТРОЙСТВА</span>
              <div className="upload-box upload-box-img">
                <img className="media-preview" src={imagePreview || DEFAULT_IMAGE} alt="" />
                <span className="upload-icon" aria-hidden="true">
                  <svg viewBox="0 0 48 48"><rect x="6" y="6" width="36" height="36" rx="4" /><circle cx="17" cy="17" r="3" /><path d="M6 35L16 25L23 32L29 26L42 39" /></svg>
                </span>
                <span className="upload-text">{image?.name || 'Добавить изображение'}</span>
                <input className="media-picker" type="file" name="image" accept="image/jpeg,image/png,image/webp"
                  aria-labelledby="image-label" onChange={(event) => setImage(event.currentTarget.files?.[0] ?? null)} />
              </div>
            </div>
            <div className="upload-field">
              <span className="field-label" id="video-label">ВИДЕО УСТРОЙСТВА</span>
              <div className="upload-box upload-box-video">
                {videoPreview ? <video className="media-preview" src={videoPreview} muted playsInline preload="metadata" />
                  : <img className="media-preview" src={DEFAULT_IMAGE} alt="" />}
                <span className="upload-icon" aria-hidden="true">
                  <svg viewBox="0 0 48 48"><rect x="5" y="12" width="28" height="24" rx="4" /><path d="M33 20L43 14V34L33 28V20Z" /></svg>
                </span>
                <span className="upload-text">{video?.name || 'Добавить короткое видео'}</span>
                <input className="media-picker" type="file" name="video" accept="video/mp4,video/webm"
                  aria-labelledby="video-label" onChange={(event) => setVideo(event.currentTarget.files?.[0] ?? null)} />
              </div>
            </div>
          </section>
          <section className="form-section">
            <h3 className="section-label">ИНФОРМАЦИЯ</h3>
            <Form.Label>НАЗВАНИЕ УСТРОЙСТВА
              <Form.Control type="text" name="title" placeholder="Введите название" maxLength={255} required />
            </Form.Label>
            <Form.Label>МОДЕЛЬ
              <Form.Control type="text" name="model" placeholder="Введите модель" maxLength={100} />
            </Form.Label>
          </section>
        </div>
        <fieldset hidden={!details} disabled={!details}>
          <section className="form-section device-characteristics">
            <h3 className="section-label">ХАРАКТЕРИСТИКИ</h3>
            <Form.Label>ТИП УСТРОЙСТВА
              <Form.Control name="type_label" defaultValue="УМНОЕ УСТРОЙСТВО" maxLength={100} required />
            </Form.Label>
            <Form.Label>ОПИСАНИЕ
              <Form.Control as="textarea" name="description" placeholder="Введите описание" maxLength={500} required />
            </Form.Label>
            <Form.Label>МАТЕМАТИЧЕСКОЕ ОЖИДАНИЕ E(X), ГБ
              <Form.Control type="number" name="traffic_mean" min={0} step="any" required />
            </Form.Label>
            <Form.Label>ДИСПЕРСИЯ D(X), ГБ²
              <Form.Control type="number" name="traffic_variance" min={0} step="any" required />
            </Form.Label>
          </section>
        </fieldset>
        {error && <p className="hint" role="alert">{error}</p>}
        <Button className="btn-apply" variant="" type="submit">
          {details ? (pending ? 'Сохранение…' : 'Сохранить черновик') : 'Далее'}
        </Button>
        {details && <Button className="w-100 mt-2" variant="outline-secondary" type="button"
          onClick={() => showDetails(false)}>Назад</Button>}
      </fieldset>
    </Form>
  </section>;
}
