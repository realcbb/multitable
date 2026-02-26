import axios from 'axios';

const API_BASE = '/api';

export const api = {
  // 表格
  getTables: () => axios.get(`${API_BASE}/tables`),
  getTableDetail: (id: string) => axios.get(`${API_BASE}/tables/${id}`),
  createTable: (name: string) => axios.post(`${API_BASE}/tables`, { name }),
  deleteTable: (id: string) => axios.delete(`${API_BASE}/tables/${id}`),
  
  // 字段
  addField: (tableId: string, field: any) => axios.post(`${API_BASE}/tables/${tableId}/fields`, field),
  deleteField: (id: string) => axios.delete(`${API_BASE}/fields/${id}`),
  
  // 记录
  getRecords: (tableId: string, page: number = 1, size: number = 20, filterField?: string, filterValue?: string) => 
    axios.get(`${API_BASE}/tables/${tableId}/records`, {
      params: { page, size, filterField, filterValue }
    }),
  addRecord: (tableId: string, data: any) => axios.post(`${API_BASE}/tables/${tableId}/records`, { data: JSON.stringify(data) }),
  updateRecord: (id: string, data: any) => axios.put(`${API_BASE}/records/${id}`, { data: JSON.stringify(data) }),
  deleteRecord: (id: string) => axios.delete(`${API_BASE}/records/${id}`),
};
