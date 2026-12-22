export type Priority = 'urgent' | 'important' | 'later';
export type TaskStatus = 'not-started' | 'in-progress' | 'finished';
export type BookStatus = 'to-read' | 'reading' | 'finished';

export interface Task {
  id: string;
  title: string;
  priority: Priority;
  status: TaskStatus;
  deadline?: string; // YYYY-MM-DD
  completedAt?: string; // ISO timestamp
  notes?: string;
}

export interface Book {
  id: string;
  title: string;
  author?: string;
  status: BookStatus;
  coverUrl?: string;
}

/** The UI depends only on this. A Cloudflare version can implement it later. */
export interface Repository {
  listTasks(): Promise<Task[]>;
  listBooks(): Promise<Book[]>;
  saveTask(task: Task): Promise<void>;
  saveBook(book: Book): Promise<void>;
  getName(): Promise<string>;
  setName(name: string): Promise<void>;
  clear(): Promise<void>; // tasks and books
}
