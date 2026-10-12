const port = process.env.TRAVELI_E2E_PORT ?? '3000';
if (!/^\d{4,5}$/.test(port) || Number(port) < 1024 || Number(port) > 65535) throw new Error('Invalid TRAVELI_E2E_PORT');
export const appOrigin = `http://127.0.0.1:${port}`;
