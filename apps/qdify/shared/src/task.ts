import { z } from 'zod';

export const TaskStatus = z.enum(['open', 'done']);
export type TaskStatus = z.infer<typeof TaskStatus>;

export const TaskPriority = z.enum(['low', 'normal', 'high']);
export type TaskPriority = z.infer<typeof TaskPriority>;

const MAX_RESCHEDULE_SECONDS = 10 * 366 * 86_400; // About ten years.

/**
 * Brings a task back after it is done. Null means the task doesn't repeat.
 * Acting on it (the scheduler) is not built yet.
 */
export const RescheduleConfig = z
  .strictObject({
    /** Whole seconds after completion at which the task comes back. At least a minute. */
    interval: z.int().min(60).max(MAX_RESCHEDULE_SECONDS),
    /**
     * True: the task comes back on its own. False: it waits in a pending-confirmation queue
     * until a client asks the owner and they approve.
     */
    autoMode: z.boolean().default(false),
  })
  .nullable();
export type RescheduleConfig = z.infer<typeof RescheduleConfig>;

const title = z.string().trim().min(1).max(500);
const notes = z.string().max(20_000).nullable();
/** Calendar date, YYYY-MM-DD, with no timezone. */
const dueDate = z.iso.date().nullable();

export const Task = z.object({
  id: z.uuid(),
  title,
  notes,
  status: TaskStatus,
  priority: TaskPriority,
  dueDate,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  completedAt: z.iso.datetime().nullable(),
  // Tasks stored before this field existed read as non-repeating.
  rescheduleConfig: RescheduleConfig.default(null),
  parent: z.uuid().nullable().default(null),
});
export type Task = z.infer<typeof Task>;

export const CreateTask = z.strictObject({
  title,
  notes: notes.default(null),
  status: TaskStatus.default('open'),
  priority: TaskPriority.default('normal'),
  dueDate: dueDate.default(null),
  rescheduleConfig: RescheduleConfig.default(null),
});
export type CreateTask = z.infer<typeof CreateTask>;
export type CreateTaskInput = z.input<typeof CreateTask>;

// Not CreateTask.partial(): that would apply the defaults and wipe omitted fields.
export const UpdateTask = z
  .strictObject({
    title: title.optional(),
    notes: notes.optional(),
    status: TaskStatus.optional(),
    priority: TaskPriority.optional(),
    dueDate: dueDate.optional(),
    /** Replaces the whole config; null stops the task repeating. */
    rescheduleConfig: RescheduleConfig.optional(),
  })
  .refine((patch) => Object.keys(patch).length > 0, 'At least one field is required');
export type UpdateTask = z.infer<typeof UpdateTask>;
export type UpdateTaskInput = z.input<typeof UpdateTask>;

export const ListTasksQuery = z.strictObject({ status: TaskStatus.optional() });
export type ListTasksQuery = z.infer<typeof ListTasksQuery>;
