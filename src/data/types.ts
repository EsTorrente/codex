export type Priority = 'urgent' | 'important' | 'later';
export type TaskStatus = 'not-started' | 'in-progress' | 'finished';
export type BookStatus = 'to-read' | 'reading' | 'finished';

export interface Item { id: string; text: string; done: boolean; subs?: Item[] }

export interface Attachment { id: string; name: string; type: string }
export interface TagStyle { emoji: string; color: string }
export interface Prefs {
  loreCategories?: string[]; loreFolders?: LoreFolder[]; archiveTagStyles?: Record<string, TagStyle>; tagStyles: Record<string, TagStyle>; bookTagStyles?: Record<string, TagStyle>; pets?: number; autoDelete: number; sound?: boolean; motion?: boolean; done?: Record<string, string>; folders?: Folder[] }
export interface LoreFolder { id: string; name: string; parent?: string }
export interface Folder { id: string; kind: 'note' | 'checklist'; name: string; color?: string } // days, 0 = never, -1 = immediately; done = finish times of auto-deleted tasks

export interface Reminder { on?: string; before: number[]; at: string }

interface Base {
  reminder?: Reminder;
  folder?: string;
  order?: number;
  icon?: string;
  color?: string;
  attachments?: Attachment[];
  id: string;
  title: string;
  deadline?: string; // YYYY-MM-DD
  notes?: string;
  tags?: string[];
  subtasks?: Item[]; // a checklist's items live here too
}

export interface Entry extends Base { kind: 'note' | 'checklist'; content?: string }
export type Draft = Base & Partial<Task> & { kind: 'task' | 'note' | 'checklist'; content?: string };

export interface Task extends Base {
  priority: Priority;
  status: TaskStatus;
  completedAt?: string; // ISO timestamp
}

export interface Book {
  id: string;
  title: string;
  author?: string;
  status: BookStatus;
  series?: string;
  description?: string;
  tags?: string[];
  owned?: boolean;
  cover?: string; // stored file id
  spine?: string; // id of the stored photo file
  crop?: { turn: number; zoom: number; x: number; y: number };
  favourite?: boolean;
  rating?: number;
  pages?: number;
  notes?: string;
  quotes?: string | { text: string; page?: string }[]; // string = saved before quotes became entries
  fanfics?: { title: string; url: string; description?: string }[];
  sessions?: { start?: string; finish?: string }[];
}

export interface Shelf {
  id: string;
  name: string;
  description?: string;
  look: 'oak' | 'walnut' | 'moss';
  order: number;
  back?: string; // colour inside the niche
  tag?: string; // name plate colour
  icon?: string;
  bookIds: string[]; // books live once; shelves only point at them
}

/** The UI depends only on this. A Cloudflare version can implement it later. */
export type ArchiveKind = 'character' | 'campaign' | 'lore' | 'doc';
/** One D&D record. `links` connect records, so nothing is ever copied. */
export interface Archive {
  id: string; kind: ArchiveKind; name: string; tags: string[]; notes: string;
  values: Record<string, string>; files: Record<string, Attachment>; links: string[];
  labels?: Record<string, string>; // text on the line to a linked record
  created?: string; updated?: string; // ISO timestamps
  schedule?: { days: number[]; start: string; end: string; times?: Record<number, { start: string; end: string }> };
  log?: Partial<Record<'sessions' | 'events', { text: string; date: string }[]>>;
}

export interface CalendarEvent { id: string; title: string; icon?: string; date: string; start?: string; end?: string; color?: string; notes?: string; reminder?: Reminder; repeat?: 'yearly' }

export interface Repository {
  listEvents(): Promise<CalendarEvent[]>;
  saveEvent(event: CalendarEvent): Promise<void>;
  deleteEvent(id: string): Promise<void>;
  listArchive(): Promise<Archive[]>;
  saveArchive(record: Archive): Promise<void>;
  deleteArchive(id: string): Promise<void>;
  listTasks(): Promise<Task[]>;
  listBooks(): Promise<Book[]>;
  saveTask(task: Task): Promise<void>;
  saveBook(book: Book): Promise<void>;
  deleteBook(id: string): Promise<void>;
  listShelves(): Promise<Shelf[]>;
  saveShelf(shelf: Shelf): Promise<void>;
  deleteShelf(id: string): Promise<void>;
  listEntries(): Promise<Entry[]>;
  saveEntry(entry: Entry): Promise<void>;
  deleteEntry(id: string): Promise<void>;
  deleteTask(id: string): Promise<void>;
  getPrefs(): Promise<Prefs | undefined>;
  setPrefs(prefs: Prefs): Promise<void>;
  saveFile(id: string, file: Blob): Promise<void>;
  getFile(id: string): Promise<Blob | undefined>;
  deleteFile(id: string): Promise<void>;
  getName(): Promise<string>;
  setName(name: string): Promise<void>;
  clear(): Promise<void>; // tasks, entries and books
}
