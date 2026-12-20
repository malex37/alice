import { describe, expect, it } from 'vitest';
import { CreateTask, RescheduleConfig, Task, UpdateTask } from './task.js';

describe('CreateTask', () => {
  it('fills defaults', () => {
    expect(CreateTask.parse({ title: ' Buy milk ' })).toEqual({
      title: 'Buy milk',
      notes: null,
      status: 'open',
      priority: 'normal',
      dueDate: null,
      rescheduleConfig: null,
    });
  });

  it('rejects blank titles and impossible dates', () => {
    expect(CreateTask.safeParse({ title: '  ' }).success).toBe(false);
    expect(CreateTask.safeParse({ title: 'x', dueDate: '2026-02-30' }).success).toBe(false);
  });
});

describe('UpdateTask', () => {
  it('leaves omitted fields out', () => {
    expect(UpdateTask.parse({ dueDate: null })).toEqual({ dueDate: null });
  });

  it('rejects empty patches and unknown fields', () => {
    expect(UpdateTask.safeParse({}).success).toBe(false);
    expect(UpdateTask.safeParse({ id: 'nope' }).success).toBe(false);
  });
});

describe('RescheduleConfig', () => {
  it('defaults to asking for confirmation', () => {
    expect(RescheduleConfig.parse({ interval: 86_400 })).toEqual({
      interval: 86_400,
      autoMode: false,
    });
  });

  it('rejects intervals that are not whole seconds of at least a minute', () => {
    for (const interval of [0, -60, 59, 90.5, '3600', Number.POSITIVE_INFINITY]) {
      expect(RescheduleConfig.safeParse({ interval }).success).toBe(false);
    }
  });

  it('rejects unknown keys, such as a misspelled one', () => {
    expect(RescheduleConfig.safeParse({ interval: 60, auto_mode: true }).success).toBe(false);
  });

  it('reads tasks stored before the field existed as not repeating', () => {
    const stored = {
      id: '0b7e1b2a-5c0e-4a8e-9a57-3b2f1c9d8e7f',
      title: 'old',
      notes: null,
      status: 'open',
      priority: 'normal',
      dueDate: null,
      createdAt: '2026-11-23T05:53:15.858Z',
      updatedAt: '2026-11-23T05:53:15.858Z',
      completedAt: null,
    };
    expect(Task.parse(stored).rescheduleConfig).toBeNull();
  });
});
