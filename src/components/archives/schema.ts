import { BookOpen, CalendarDays, Crown, Gem, Map, MapPin, PawPrint, ScrollText, Sparkles, UserRound, Users, WandSparkles } from 'lucide-react';
import type { Archive } from '../../data/types';

export interface Field { key: string; label: string; type?: 'area' | 'number' | 'select' | 'image' | 'file'; options?: string[]; tab?: string }
export type Kind = 'character' | 'campaign' | 'lore';

const area = (key: string, label: string, tab = 'Overview'): Field => ({ key, label, type: 'area', tab });
const text = (key: string, label: string): Field => ({ key, label });

export const kinds: { [K in Kind]: { label: string; one: string; Icon: typeof Map; fields: Field[] } } = {
  character: { label: 'Characters', one: 'character', Icon: Users, fields: [
    { key: 'portrait', label: 'Portrait', type: 'image' }, text('race', 'Race / species'), text('class', 'Class'), text('subclass', 'Subclass'),
    { key: 'level', label: 'Level', type: 'number' }, { key: 'alignment', label: 'Alignment', type: 'select',
      options: ['Lawful good', 'Neutral good', 'Chaotic good', 'Lawful neutral', 'True neutral', 'Chaotic neutral', 'Lawful evil', 'Neutral evil', 'Chaotic evil'] },
    text('player', 'Player name'), area('description', 'Description'), area('background', 'Background'), area('backstory', 'Backstory'),
    area('traits', 'Personality traits'), area('ideals', 'Ideals'), area('bonds', 'Bonds'), area('flaws', 'Flaws'),
    { key: 'sheet', label: 'Character sheet', type: 'file', tab: 'Character sheet' }] },
  campaign: { label: 'Campaigns', one: 'campaign', Icon: Map, fields: [
    { key: 'portrait', label: 'Cover art', type: 'image' }, { key: 'status', label: 'Status', type: 'select', options: ['Ongoing', 'On hold', 'Completed'] },
    text('dm', 'Dungeon Master'), area('description', 'Description'), area('party', 'Other party members', 'Party'), area('npcs', 'Important NPCs', 'Party'),
    area('locations', 'Locations')] },
  lore: { label: 'Lorekeeper', one: 'lore entry', Icon: ScrollText, fields: [
    { key: 'portrait', label: 'Main image', type: 'image' }, { key: 'category', label: 'Category', type: 'select' }, area('description', 'Description'),
    { key: 'file', label: 'Attached file', type: 'file' }] },
};
export const loreDefaults = ['Gods', 'Kingdoms', 'Creatures', 'Spells', 'Magical items', 'NPCs', 'Locations', 'Events', 'Homebrew rules'];

/** What a record looks like on cards and on the map. */
export const nodeType = (r: Archive) => (r.kind === 'lore' && r.values.category === 'Locations' ? 'location' : r.kind as Kind);
export const nodeNames = { character: 'Character', campaign: 'Campaign', lore: 'Lore', location: 'Location' } as const;
export const iconOf = (r: Archive) => (nodeType(r) === 'location' ? MapPin : kinds[r.kind as Kind].Icon);

export const ownerOf = (r: Archive) => r.values.owner ?? (r.values.player ? 'other' : 'mine');

const categoryIcons: Record<string, typeof Map> = {
  Gods: Sparkles, Kingdoms: Crown, Creatures: PawPrint, Spells: WandSparkles, 'Magical items': Gem,
  NPCs: UserRound, Locations: MapPin, Events: CalendarDays, 'Homebrew rules': BookOpen,
};
export const categoryIcon = (name?: string) => categoryIcons[name ?? ''] ?? ScrollText;
export const nodePlurals: Record<keyof typeof nodeNames, string> = { character: 'Characters', campaign: 'Campaigns', lore: 'Lore', location: 'Locations' };
