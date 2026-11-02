import axios from 'axios';
import { useQuery } from 'react-query';

// Origem dos dados do painel. Por ora são arquivos estáticos em /public/risco-data; a ideia é servir do backend (monitoraea-colab).
const BASE = import.meta.env.VITE_RISCO_DATA_URL ?? '/risco-data/';

async function load() {
  const get = async (f) => (await axios.get(`${BASE}${f}`)).data;
  const [dados, malha, meta] = await Promise.all([get('dados.json'), get('malha.json'), get('meta.json')]);
  return { dados, malha, meta };
}

export function useRiscoData() {
  return useQuery(['risco-painel'], load, { staleTime: Infinity, cacheTime: Infinity, refetchOnWindowFocus: false, retry: false });
}
