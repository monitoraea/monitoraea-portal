import axios from 'axios';
import { useQuery } from 'react-query';

// Dados do painel: vêm do backend (monitoraea-colab) em <VITE_SERVER>risco/{dados,malha,meta}.
// Para trabalhar sem backend, VITE_RISCO_DATA_URL pode apontar para uma pasta com dados.json, malha.json e meta.json.
const STATIC = import.meta.env.VITE_RISCO_DATA_URL;
const url = (name) => (STATIC ? `${STATIC}${name}.json` : `${import.meta.env.VITE_SERVER}risco/${name}`);

async function load() {
  const get = async (name) => (await axios.get(url(name))).data;
  const [dados, malha, meta] = await Promise.all([get('dados'), get('malha'), get('meta')]);
  return { dados, malha, meta };
}

export function useRiscoData() {
  return useQuery(['risco-painel'], load, { staleTime: Infinity, cacheTime: Infinity, refetchOnWindowFocus: false, retry: false });
}
