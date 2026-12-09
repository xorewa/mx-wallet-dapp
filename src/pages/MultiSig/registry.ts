import axios from 'axios';

export type BoardRecord = {
  id: number;
  address: string;
  contract: string;
};

// A private client ensures the wallet's global axios interceptors cannot
// attach another account/network token or forward the bearer elsewhere.
const api = axios.create();

const options = (url: string, token: string) => {
  if (!url || !token)
    throw new Error('Tools service authentication is required.');
  return {
    baseURL: url,
    headers: { Authorization: `Bearer ${token}` }
  };
};

export const listBoards = async (url: string, token: string) => {
  const { data } = await api.get<BoardRecord[]>(
    '/multisig/contract',
    options(url, token)
  );
  return data;
};

export const saveBoard = async (
  url: string,
  token: string,
  contract: string
) => {
  const { data } = await api.post<BoardRecord>(
    '/multisig/contract',
    { contract },
    options(url, token)
  );
  return data;
};

export const removeBoard = async (url: string, token: string, id: number) => {
  await api.delete(`/multisig/contract/${id}`, options(url, token));
};
