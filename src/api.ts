import axios from 'axios';
import type { SmartDevice } from './types';

export const api = axios.create({ baseURL: '/api', timeout: 10_000 });

interface DeviceResponse extends Omit<SmartDevice, 'image' | 'video'> {
  image_key: string | null;
  video_key: string | null;
}

interface DraftResponse extends DeviceResponse {
  model: string | null;
}

export type DeviceDraft = SmartDevice & Pick<DraftResponse, 'model'>;

interface CatalogueResponse {
  total: number;
  page: number;
  limit: number;
  data: DeviceResponse[];
}

export interface FeedCursor {
  batch_id: string | null;
  batch_number: number | null;
  position: number | null;
  batch_size: number | null;
}

interface FeedResponse extends DeviceResponse, FeedCursor {}

export interface FeedQuery {
  id?: number;
  next?: boolean;
  batch?: string;
}

export interface User {
  id: number;
  username: string;
}

const mediaBase = (import.meta.env.VITE_MEDIA_BASE_URL || 'http://localhost:9000/media').replace(/\/$/, '');
const mediaUrl = (key: string | null) => key ? mediaBase + '/' + key.split('/').map(encodeURIComponent).join('/') : null;

function toDevice({ image_key, video_key, ...device }: DeviceResponse): SmartDevice {
  return { ...device, image: mediaUrl(image_key), video: mediaUrl(video_key) };
}

export async function getCatalogue(meanMax: number, page: number, limit: number, signal: AbortSignal) {
  const { data } = await api.get<CatalogueResponse>('/smart_devices', {
    params: { mean_max: meanMax, page, limit }, signal,
  });
  return { ...data, data: data.data.map(toDevice) };
}

export async function getFeed(query?: FeedQuery) {
  try {
    const { data } = await api.get<FeedResponse>('/smart_devices/feed', { params: query });
    const { batch_id, batch_number, position, batch_size, ...device } = data;
    return { device: toDevice(device), cursor: { batch_id, batch_number, position, batch_size } };
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404 && !query?.id) return null;
    throw error;
  }
}

export async function getDraft(signal?: AbortSignal): Promise<DeviceDraft | null> {
  try {
    const { data } = await api.get<DraftResponse>('/smart_devices/draft', { signal });
    return { ...toDevice(data), model: data.model };
  } catch (reason) {
    if (axios.isAxiosError(reason) && reason.response?.status === 404) return null;
    throw reason;
  }
}

export async function createDraft(form: FormData): Promise<DeviceDraft> {
  const { data } = await api.post<DraftResponse>('/smart_devices', form);
  return { ...toDevice(data), model: data.model };
}
