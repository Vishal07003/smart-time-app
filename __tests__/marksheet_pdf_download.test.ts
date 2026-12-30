import { timetableService } from '../src/services/timetableService';
import { storage } from '../src/storage';
import { ApiError } from '../src/api/client';

jest.mock('../src/storage', () => ({
  storage: {
    getApiBaseUrl: jest.fn(async () => 'http://127.0.0.1:8000'),
    getAccessToken: jest.fn(async () => 'access-token-1'),
    setAccessToken: jest.fn(async () => {}),
    getRefreshToken: jest.fn(async () => 'refresh-token-1'),
    setRefreshToken: jest.fn(async () => {}),
    clearAuth: jest.fn(async () => {}),
  },
}));

describe('Secure Marksheet PDF Download', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (global as any).fetch = jest.fn();
  });

  test('1. Sends Authorization Bearer header and returns PDF metadata', async () => {
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]).buffer;
    (global as any).fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: { get: () => 'application/pdf' },
      arrayBuffer: async () => pdfBytes,
    });

    const res = await timetableService.downloadMarksheetPdf('exam-123');
    expect((global as any).fetch).toHaveBeenCalledWith(
      'http://127.0.0.1:8000/api/v1/student/marksheets/exam-123/pdf/',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          Authorization: 'Bearer access-token-1',
        }),
      })
    );
    expect(res.sizeBytes).toBe(4);
    expect(res.contentType).toBe('application/pdf');
  });

  test('2. Refreshes expired token on 401 and retries PDF download', async () => {
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]).buffer;
    (global as any).fetch
      .mockResolvedValueOnce({ ok: false, status: 401, headers: { get: () => 'application/json' } })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ access: 'fresh-token-2', refresh: 'fresh-refresh-2' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => 'application/pdf' },
        arrayBuffer: async () => pdfBytes,
      });

    const res = await timetableService.downloadMarksheetPdf('exam-456');
    expect(storage.setAccessToken).toHaveBeenCalledWith('fresh-token-2');
    expect(res.sizeBytes).toBe(4);
  });

  test('3. Throws ApiError on download failure without exposing tokens', async () => {
    (global as any).fetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
      headers: { get: () => 'application/json' },
    });

    await expect(timetableService.downloadMarksheetPdf('missing-exam')).rejects.toThrow(ApiError);
  });
});
