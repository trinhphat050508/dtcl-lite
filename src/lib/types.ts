export interface MetaVersion {
  setNumber: number;
  setName: string;
  patchVersion: string;
  updatedAt: string;
}

export type ChampionCost = 1 | 2 | 3 | 4 | 5 | 7;

export interface Champion {
  id: string;
  name: string;
  cost: ChampionCost;
  traits: string[];
  icon?: string;
}

export interface Trait {
  id: string;
  name: string;
  breakpoints: number[];
  icon?: string;
}

export interface BaseComponent {
  id: string;
  name: string;
  shortName: string;
  stat: string;
  icon?: string;
}

export interface CompletedItem {
  id: string;
  name: string;
  recipe: [string, string];
  summary: string;
  tags: string[];
  icon?: string;
}

export interface ItemsDataset {
  components: BaseComponent[];
  completed: CompletedItem[];
}

export type Tier = 'S' | 'A' | 'B';
export type Difficulty = 'Dễ' | 'Trung bình' | 'Khó';
export type Playstyle = 'Reroll' | 'Fast 8' | 'Tempo';
export type UnitRole = 'carry' | 'tank' | 'support';
export type AugmentCategory = 'Kinh tế' | 'Trang bị' | 'Giao tranh';

export interface CompUnit {
  championId: string;
  role: UnitRole;
  starLevel?: 2 | 3;
  items: string[];
  pos: [number, number];
}

export interface Comp {
  id: string;
  name: string;
  tier: Tier;
  difficulty: Difficulty;
  playstyle: Playstyle;
  augmentTags?: AugmentCategory[];
  coreTraits: { traitId: string; count: number }[];
  units: CompUnit[];
  notes: {
    early: string;
    mid: string;
    late: string;
  };
  avgPlace?: number;
  winRate?: number;
}
