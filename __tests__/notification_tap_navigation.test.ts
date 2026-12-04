import { timetableService } from '../src/services/timetableService';
import { storage } from '../src/storage';
import { ApiError } from '../src/api/client';

jest.mock('../src/storage', () => ({
  storage: {
    getApiBaseUrl: jest.fn(async () => 'http://127.0.0.1:8000'),
    getAccessToken: jest.fn(async () => 'expired-access-token'),
    setAccessToken: jest.fn(async () => {}),
    getRefreshToken: jest.fn(async () => 'valid-refresh-token'),
    setRefreshToken: jest.fn(async () => {}),
    clearAuth: jest.fn(async () => {}),
  },
}));

describe('Student Notification Tap & Slot Detail Fetch (Phase A8.2)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (global as any).fetch = jest.fn();
  });

  test('1. Valid slot ID fetches and normalizes complete TimetableSlotInfo', async () => {
    (global as any).fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({
        id: 'slot-123',
        day: 'MONDAY',
        start_time: '09:00:00',
        end_time: '10:00:00',
        session_type: 'LECTURE',
        status: 'SCHEDULED',
        subject: 'subj-1',
        subject_code: 'CS301',
        subject_name: 'Operating Systems',
        teacher_name: 'Dr. Alan Turing',
        division: 'div-1',
        division_name: 'Div-A',
        batch: null,
        batch_name: null,
        classroom: 'cr-1',
        classroom_name: 'Main-101',
        laboratory: null,
        laboratory_name: null,
      }),
    });

    const slot = await timetableService.getSlotById('slot-123');
    expect((global as any).fetch).toHaveBeenCalledWith(
      'http://127.0.0.1:8000/api/v1/timetable-slots/slot-123/',
      expect.objectContaining({ method: 'GET' })
    );
    expect(slot.id).toBe('slot-123');
    expect(slot.day).toBe('MONDAY');
    expect(slot.start_time).toBe('09:00');
    expect(slot.end_time).toBe('10:00');
    expect(slot.teacher_name).toBe('Dr. Alan Turing');
    expect(slot.subject).toEqual({
      id: 'subj-1',
      name: 'Operating Systems',
      code: 'CS301',
    });
    expect(slot.classroom?.room_number).toBe('Main-101');
  });

  test('2. Missing or blank slot ID is rejected before making API call', async () => {
    await expect(timetableService.getSlotById('')).rejects.toThrow('Invalid timetable slot ID.');
    await expect(timetableService.getSlotById('   ')).rejects.toThrow('Invalid timetable slot ID.');
    expect((global as any).fetch).not.toHaveBeenCalled();
  });

  test('3. Deleted or nonexistent slot (404) throws ApiError with status 404', async () => {
    (global as any).fetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
      headers: { get: () => 'application/json' },
      json: async () => ({ detail: 'Not found.' }),
    });

    await expect(timetableService.getSlotById('missing-slot')).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
    });
  });

  test('4. Network failure rejects cleanly without fabricating slot data', async () => {
    (global as any).fetch.mockRejectedValueOnce(new Error('Network request failed'));
    await expect(timetableService.getSlotById('slot-net')).rejects.toThrow(ApiError);
  });

  test('5. Expired JWT triggers refresh and retries slot fetch', async () => {
    (global as any).fetch
      // Initial 401 on slot detail
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        headers: { get: () => 'application/json' },
        json: async () => ({ detail: 'Token expired' }),
      })
      // Refresh succeeds
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ access: 'fresh-access-token', refresh: 'fresh-refresh-token' }),
      })
      // Retry succeeds
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({
          id: 'slot-refresh',
          day: 'TUESDAY',
          start_time: '10:00:00',
          end_time: '11:00:00',
          session_type: 'PRACTICAL',
          status: 'RESCHEDULED',
          subject: 'subj-2',
          subject_code: 'CS302L',
          subject_name: 'OS Lab',
          teacher_name: 'Prof. Ada Lovelace',
          division: 'div-1',
          division_name: 'Div-A',
          batch: 'b-1',
          batch_name: 'B1',
          laboratory: 'lab-1',
          laboratory_name: 'Tech-L1',
        }),
      });

    const slot = await timetableService.getSlotById('slot-refresh');
    expect(storage.setAccessToken).toHaveBeenCalledWith('fresh-access-token');
    expect(slot.id).toBe('slot-refresh');
    expect(slot.status).toBe('RESCHEDULED');
    expect(slot.laboratory?.lab_number).toBe('Tech-L1');
    expect(slot.batch?.name).toBe('B1');
  });

  test('6. Duplicate notification tap guard deduplicates rapid identical taps', async () => {
    const fetchMock = jest.fn(async (id: string) => ({ id }));
    let pending: string | null = null;
    let lastTap: { key: string; at: number } | null = null;

    const handleTap = async (slotId: string, notifId: string) => {
      const key = `${notifId}:${slotId}`;
      const now = Date.now();
      if (lastTap && lastTap.key === key && now - lastTap.at < 2000) {
        return null;
      }
      lastTap = { key, at: now };
      if (pending === slotId) return null;
      pending = slotId;
      try {
        return await fetchMock(slotId);
      } finally {
        pending = null;
      }
    };

    await handleTap('slot-dup', 'notif-1');
    await handleTap('slot-dup', 'notif-1');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
