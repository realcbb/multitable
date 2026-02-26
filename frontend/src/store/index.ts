import { create } from 'zustand';
import { api } from '../api';

interface Table {
  id: string;
  name: string;
  createdAt?: string;
}

interface Field {
  id: string;
  tableId: string;
  name: string;
  type: string;
  options?: string;
  orderIndex?: number;
  required?: number;
  validation?: string;
  rules?: string;
}

interface Record {
  id: string;
  tableId: string;
  data: string;
  createdAt?: string;
}

interface AppState {
  tables: Table[];
  currentTable: Table | null;
  fields: Field[];
  records: Record[];
  view: 'table' | 'form';
  
  loadTables: () => Promise<void>;
  selectTable: (table: Table) => Promise<void>;
  createTable: (name: string) => Promise<void>;
  deleteTable: (id: string) => Promise<void>;
  addField: (field: Omit<Field, 'id' | 'tableId'>) => Promise<void>;
  loadRecords: () => Promise<void>;
  addRecord: (data: any) => Promise<void>;
  updateRecord: (id: string, data: any) => Promise<void>;
  setView: (view: 'table' | 'form') => void;
}

export const useStore = create<AppState>((set, get) => ({
  tables: [],
  currentTable: null,
  fields: [],
  records: [],
  view: 'table',
  
  loadTables: async () => {
    const res = await api.getTables();
    set({ tables: res.data });
  },
  
  selectTable: async (table: Table) => {
    const res = await api.getTableDetail(table.id);
    set({ currentTable: table, fields: res.data.fields || [] });
  },
  
  createTable: async (name: string) => {
    await api.createTable(name);
    await get().loadTables();
  },
  
  deleteTable: async (id: string) => {
    await api.deleteTable(id);
    await get().loadTables();
    set({ currentTable: null, fields: [], records: [] });
  },
  
  loadRecords: async () => {
    const { currentTable } = get();
    if (!currentTable) return;
    const res = await api.getRecords(currentTable.id);
    set({ records: res.data });
  },
  
  addField: async (field: Omit<Field, 'id' | 'tableId'>) => {
    const { currentTable } = get();
    if (!currentTable) return;
    await api.addField(currentTable.id, field);
    await get().selectTable(currentTable);
  },
  
  addRecord: async (data: any) => {
    const { currentTable } = get();
    if (!currentTable) return;
    await api.addRecord(currentTable.id, data);
    await get().loadRecords();
  },
  
  updateRecord: async (id: string, data: any) => {
    await api.updateRecord(id, data);
    await get().loadRecords();
  },
  
  setView: (view: 'table' | 'form') => {
    set({ view });
  },
}));
