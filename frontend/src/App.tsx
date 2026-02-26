import { useEffect, useState, useMemo } from 'react';
import { Button, Modal, Form, Input, Select, Table as AntTable, Space, Card, message, Tag, InputNumber, DatePicker, Popconfirm, Upload, Divider, Drawer } from 'antd';
import { PlusOutlined, DeleteOutlined, EditOutlined, LinkOutlined, FormOutlined, DownloadOutlined, CopyOutlined, FilterOutlined } from '@ant-design/icons';
import { useStore } from './store';
import axios from 'axios';
import type { ColumnsType } from 'antd/es/table';
import { ValidationConfig } from './components/ValidationConfig';
import { RulesConfig } from './components/RulesConfig';

const FIELD_TYPES = [
  { value: 'text', label: '文本' },
  { value: 'number', label: '数字' },
  { value: 'date', label: '日期' },
  { value: 'single_select', label: '单选' },
  { value: 'multi_select', label: '多选' },
  { value: 'image', label: '图片' },
  { value: 'voice', label: '语音' },
];

const FILTER_OPERATORS = [
  { value: 'contains', label: '包含' },
  { value: 'equals', label: '等于' },
  { value: 'notEquals', label: '不等于' },
  { value: 'startsWith', label: '开头是' },
  { value: 'endsWith', label: '结尾是' },
  { value: 'gt', label: '大于', types: ['number', 'date'] },
  { value: 'gte', label: '大于等于', types: ['number', 'date'] },
  { value: 'lt', label: '小于', types: ['number', 'date'] },
  { value: 'lte', label: '小于等于', types: ['number', 'date'] },
  { value: 'isEmpty', label: '为空' },
  { value: 'isNotEmpty', label: '不为空' },
];

interface RecordData {
  key: string;
  _id: string;
  data: Record<string, any>;
}

function App() {
  const { tables, currentTable, fields, view, loadTables, selectTable, createTable, deleteTable, addField, updateRecord, setView } = useStore();
  const [records, setRecords] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalRecords, setTotalRecords] = useState(0);
  
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isAddFieldModalOpen, setIsAddFieldModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isEditRecordModalOpen, setIsEditRecordModalOpen] = useState(false);
  const [isEditFieldModalOpen, setIsEditFieldModalOpen] = useState(false);
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any>(null);
  const [editingField, setEditingField] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [formValues, setFormValues] = useState<any>({});
  const [editFormValues, setEditFormValues] = useState<any>({});
  const [filters, setFilters] = useState<Array<{field: string, operator: string, value: string}>>([]);
  const [filterLogic, setFilterLogic] = useState<'AND' | 'OR'>('AND');
  const [generatedLink, setGeneratedLink] = useState('');
  
  const [createForm] = Form.useForm();
  const [addFieldForm] = Form.useForm();
  const [taskForm] = Form.useForm();
  const [recordForm] = Form.useForm();
  const [editRecordForm] = Form.useForm();
  const [editFieldForm] = Form.useForm();

  // 联动规则计算
  const fieldIdToName = useMemo(() => {
    const map: Record<string, string> = {};
    fields.forEach(f => { map[f.id] = f.name; });
    return map;
  }, [fields]);

  const computeFieldState = (field: any, currentFormValues: any) => {
    if (!field.rules) return { visible: true, required: !!field.required };
    try {
      const rules = JSON.parse(field.rules);
      const conditionsWithName = rules.conditions.map((c: any) => ({
        ...c,
        fieldName: fieldIdToName[c.fieldId] || c.fieldId,
      }));

      const hasAnyValue = conditionsWithName.some((c: any) => {
        const value = currentFormValues?.[c.fieldName];
        return value !== undefined && value !== null && value !== '';
      });

      if (!hasAnyValue) return { visible: true, required: !!field.required };

      const match = conditionsWithName.every((c: any) => {
        const relatedField = currentFormValues?.[c.fieldName];
        const conditionValue = c.value;
        switch (c.operator) {
          case 'equals': return String(relatedField) === String(conditionValue);
          case 'notEquals': return String(relatedField) !== String(conditionValue);
          case 'contains': return String(relatedField || '').includes(conditionValue || '');
          case 'isEmpty': return relatedField === undefined || relatedField === null || relatedField === '';
          case 'isNotEmpty': return relatedField !== undefined && relatedField !== null && relatedField !== '';
          default: return true;
        }
      });

      if (match) {
        return { visible: rules.action !== 'hide', required: rules.action === 'required' };
      }
      if (rules.action === 'show') return { visible: false, required: false };
      return { visible: true, required: !!field.required };
    } catch {
      return { visible: true, required: !!field.required };
    }
  };

  useEffect(() => {
    loadTables();
  }, []);

  useEffect(() => {
    if (currentTable) {
      loadTasks();
      // 切换表格后加载第一页数据
      loadRecords(1, pageSize);
    }
  }, [currentTable]);
  
  // 加载记录（分页）
  const loadRecords = async (page: number = 1, size: number = 20, filterField?: string, filterValue?: string) => {
    if (!currentTable) return;
    const res = await axios.get(`/api/tables/${currentTable.id}/records`, {
      params: { page, size, filterField, filterValue }
    });
    setRecords(res.data.data || []);
    setTotalRecords(res.data.total || 0);
    setCurrentPage(res.data.page || page);
  };

  // 刷新当前页数据
  const refreshRecords = () => {
    loadRecords(currentPage, pageSize);
  };

  const loadTasks = async () => {
    if (!currentTable) return;
    const res = await axios.get(`/api/tasks?tableId=${currentTable.id}`);
    setTasks(res.data);
  };

  const handleCreateTable = async (values: any) => {
    await createTable(values.name);
    setIsCreateModalOpen(false);
    createForm.resetFields();
    message.success('表格创建成功');
  };

  const handleAddField = async (values: any) => {
    console.log('添加字段 - 原始值:', values);
    
    // 处理 validation 和 rules 为 JSON 字符串
    const fieldData = {
      ...values,
      validation: values.validation?.type && values.validation.type !== 'none' 
        ? JSON.stringify(values.validation) 
        : null,
      rules: values.rules?.conditions?.length 
        ? JSON.stringify(values.rules) 
        : null,
    };
    
    console.log('添加字段 - 发送数据:', fieldData);
    
    await addField(fieldData);
    setIsAddFieldModalOpen(false);
    addFieldForm.resetFields();
    message.success('字段添加成功');
  };

  const handleEditField = (field: any) => {
    setEditingField(field);
    // 解析 JSON 字段
    const validation = field.validation ? JSON.parse(field.validation) : { type: 'none' };
    const rules = field.rules ? JSON.parse(field.rules) : { conditions: [], action: 'show' };
    
    editFieldForm.setFieldsValue({
      name: field.name,
      type: field.type,
      options: field.options,
      required: field.required,
      validation,
      rules,
    });
    setIsEditFieldModalOpen(true);
  };

  const handleUpdateField = async (values: any) => {
    if (!editingField) return;
    console.log('更新字段 - 原始值:', values);
    
    // 处理 validation 和 rules 为 JSON 字符串
    const fieldData = {
      ...values,
      validation: values.validation?.type && values.validation.type !== 'none' 
        ? JSON.stringify(values.validation) 
        : null,
      rules: values.rules?.conditions?.length 
        ? JSON.stringify(values.rules) 
        : null,
    };
    
    console.log('更新字段 - 发送数据:', fieldData);
    
    await axios.put(`/api/fields/${editingField.id}`, fieldData);
    setIsEditFieldModalOpen(false);
    setEditingField(null);
    editFieldForm.resetFields();
    message.success('字段更新成功');
    if (currentTable) selectTable(currentTable);
  };

  const handleDeleteField = async (field: any) => {
    await axios.delete(`/api/fields/${field.id}`);
    message.success('字段删除成功');
    refreshRecords();
  };

  const handleCreateTask = async (values: any) => {
    const res = await axios.post('/api/tasks', {
      tableId: currentTable?.id,
      name: values.name,
      expireDays: values.expireDays,
    });
    const link = `${window.location.origin}${res.data.shareUrl}`;
    setGeneratedLink(link);
    message.success('任务创建成功');
    setIsTaskModalOpen(false);
    taskForm.resetFields();
    loadTasks();
  };

  const handleSelectTable = (table: any) => {
    // 切换表格时清空筛选
    setFilters([]);
    setCurrentPage(1);
    selectTable(table);
    // loadRecords 会在 useEffect 里调用，不需要重复调用
  };

  // 验证字段值
  const validateFieldValue = (field: any, value: any): string | null => {
    if (!field.validation) return null;
    
    const validation = typeof field.validation === 'string' 
      ? JSON.parse(field.validation) 
      : field.validation;
    
    if (!validation || validation.type === 'none') return null;
    
    // 空值且非必填时不验证
    if (!value && field.required !== 1) return null;
    
    switch (validation.type) {
      case 'phone':
        if (!/^1[3-9]\d{9}$/.test(value)) {
          return '手机号格式不正确';
        }
        break;
      case 'email':
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          return '邮箱格式不正确';
        }
        break;
      case 'idCard':
        if (!/(^\d{15}$)|(^\d{18}$)|(^\d{17}(\d|X|x)$)/.test(value)) {
          return '身份证格式不正确';
        }
        break;
      case 'url':
        if (!/^https?:\/\/.+/.test(value)) {
          return 'URL 格式不正确';
        }
        break;
      case 'number':
        const num = Number(value);
        if (isNaN(num)) return '必须是数字';
        if (validation.min !== undefined && num < validation.min) return `不能小于${validation.min}`;
        if (validation.max !== undefined && num > validation.max) return `不能大于${validation.max}`;
        break;
      case 'length':
        const len = String(value).length;
        if (validation.minLength !== undefined && len < validation.minLength) return `长度不能小于${validation.minLength}`;
        if (validation.maxLength !== undefined && len > validation.maxLength) return `长度不能大于${validation.maxLength}`;
        break;
      case 'regex':
        if (validation.pattern && !new RegExp(validation.pattern).test(value)) {
          return `格式不符合要求 (${validation.pattern})`;
        }
        break;
    }
    
    return null;
  };

  const handleAddRecord = async (values: any) => {
    if (!currentTable) return;
    
    // 先验证所有字段
    for (const [key, value] of Object.entries(values)) {
      const field = fields.find(f => f.name === key);
      if (field) {
        const error = validateFieldValue(field, value);
        if (error) {
          message.error(`${field.name}：${error}`);
          return;
        }
      }
    }
    
    const processedData: any = {};
    
    // 处理每个字段
    for (const [key, value] of Object.entries(values)) {
      const field = fields.find(f => f.name === key);
      
      if (field?.type === 'image' && value && typeof value === 'object' && 'url' in value) {
        processedData[key] = value.url;
      } else if (field?.type === 'voice' && value && typeof value === 'object' && 'url' in value) {
        processedData[key] = value.url;
      } else {
        processedData[key] = value;
      }
    }
    
    await axios.post(`/api/tables/${currentTable.id}/records`, { data: JSON.stringify(processedData) });
    recordForm.resetFields();
    setFormValues({});
    message.success('记录添加成功');
    refreshRecords();
  };

  const handleEditRecord = (record: any) => {
    setEditingRecord(record);
    // 解析 JSON 数据
    const data = typeof record.data === 'string' ? JSON.parse(record.data) : record.data;
    // 处理图片和语音字段的显示
    fields.forEach(field => {
      if (['image', 'voice'].includes(field.type) && data[field.name]) {
        // 图片/语音存的是 URL，不需要特殊处理
      }
    });
    editRecordForm.setFieldsValue(data);
    setEditFormValues(data);
    setIsEditRecordModalOpen(true);
  };

  const handleUpdateRecord = async (values: any) => {
    if (!editingRecord) return;
    
    // 先验证所有字段
    for (const [key, value] of Object.entries(values)) {
      const field = fields.find(f => f.name === key);
      if (field) {
        const error = validateFieldValue(field, value);
        if (error) {
          message.error(`${field.name}：${error}`);
          return;
        }
      }
    }
    
    await updateRecord(editingRecord._id, values);
    setIsEditRecordModalOpen(false);
    setEditingRecord(null);
    editRecordForm.resetFields();
    message.success('记录更新成功');
    refreshRecords();
  };

  const handleDeleteRecord = async (id: string) => {
    await axios.delete(`/api/records/${id}`);
    message.success('记录删除成功');
    refreshRecords();
  };

  const handleCloseTask = async (task: any) => {
    await axios.put(`/api/tasks/${task.id}`, { status: 'closed' });
    message.success('任务已关闭');
    loadTasks();
  };

  const applyFilters = async () => {
    if (!currentTable) return;
    
    // 多字段筛选暂不分页，返回所有匹配结果
    const res = await axios.post(`/api/tables/${currentTable.id}/records/filter`, {
      filters,
      logic: filterLogic
    });
    setRecords(res.data);
    setTotalRecords(res.data.length);
    setIsFilterDrawerOpen(false);
    message.success(`筛选出 ${res.data.length} 条记录`);
  };

  const clearFilters = async () => {
    setFilters([]);
    setCurrentPage(1);
    if (!currentTable) return;
    
    // 重新加载所有记录（分页）
    await loadRecords(1, pageSize);
    message.success('已清除筛选');
  };

  const tableColumns: ColumnsType<RecordData> = [
    ...fields.map(field => ({
      title: (
        <Space>
          <span>{field.name}</span>
          <Space size={2}>
            {/* 所有字段都显示编辑图标 */}
            <Button 
              type="text" 
              size="small" 
              icon={<EditOutlined />} 
              onClick={() => handleEditField(field)}
              title="编辑字段"
            />
            <Popconfirm title="确定删除此字段？" onConfirm={() => handleDeleteField(field)}>
              <Button 
                type="text" 
                size="small" 
                danger 
                icon={<DeleteOutlined />}
                title="删除字段"
              />
            </Popconfirm>
          </Space>
        </Space>
      ),
      dataIndex: ['data', field.name],
      key: field.id,
      render: (value: any) => {
        if (Array.isArray(value)) return value.join(', ');
        if (field.type === 'image' && value) {
          return <img src={value} alt="" style={{ maxHeight: 50, cursor: 'pointer' }} onClick={() => window.open(value, '_blank')} />;
        }
        if (field.type === 'voice' && value) {
          return (
            <audio controls style={{ height: 32 }}>
              <source src={value} />
              您的浏览器不支持音频播放
            </audio>
          );
        }
        return value;
      },
    })),
    {
      title: '操作',
      key: 'action',
      fixed: 'right' as const,
      width: 150,
      render: (_: any, record: any) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => handleEditRecord(record)} />
          <Popconfirm title="确定删除？" onConfirm={() => handleDeleteRecord(record._id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const tableData: RecordData[] = records.map(record => ({
    key: record.id,
    _id: record.id,
    data: JSON.parse(record.data || '{}'),
  }));

  const taskColumns: ColumnsType<any> = [
    { title: '任务名称', dataIndex: 'name', key: 'name' },
    { 
      title: '状态', 
      dataIndex: 'status', 
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'active' ? 'green' : 'red'}>
          {status === 'active' ? '进行中' : '已关闭'}
        </Tag>
      ),
    },
    { 
      title: '过期时间', 
      dataIndex: 'expireAt', 
      key: 'expireAt',
      render: (expireAt: string) => expireAt ? new Date(expireAt).toLocaleString() : '永不过期',
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, task: any) => (
        <Space>
          <Button 
            size="small" 
            icon={<CopyOutlined />}
            onClick={() => {
              const url = `${window.location.origin}/form/${task.shareToken}`;
              navigator.clipboard.writeText(url);
              message.success('链接已复制');
            }}
          >
            复制
          </Button>
          {task.status === 'active' && (
            <Popconfirm title="确定关闭？" onConfirm={() => handleCloseTask(task)}>
              <Button size="small" danger>关闭</Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="app-container">
      <div className="header">
        <h1>🔨 多维表格</h1>
        <Space>
          <Button icon={<FormOutlined />} onClick={() => setIsTaskModalOpen(true)}>
            创建填表任务
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsCreateModalOpen(true)}>
            新建表格
          </Button>
        </Space>
      </div>

      <div className="content">
        <div style={{ marginBottom: 16, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {tables.map(table => (
            <Button
              key={table.id}
              type={currentTable?.id === table.id ? 'primary' : 'default'}
              onClick={() => handleSelectTable(table)}
            >
              {table.name}
            </Button>
          ))}
        </div>

        {currentTable && (
          <Card className="table-card">
            <div className="table-header">
              <h2>{currentTable.name}</h2>
              <Space>
                <Button onClick={() => setIsAddFieldModalOpen(true)}>添加字段</Button>
                <Button onClick={() => window.open(`/api/tables/${currentTable.id}/export`)}>
                  <DownloadOutlined /> 导出
                </Button>
                <Button type="primary" onClick={() => setView(view === 'table' ? 'form' : 'table')}>
                  {view === 'table' ? '表单视图' : '表格视图'}
                </Button>
                <Button danger icon={<DeleteOutlined />} onClick={() => deleteTable(currentTable.id)}>
                  删除表格
                </Button>
              </Space>
            </div>

            <div className="table-body">
              {view === 'table' ? (
                <>
                  <Space style={{ marginBottom: 16, flexWrap: 'wrap' }}>
                    <Button icon={<FilterOutlined />} onClick={() => setIsFilterDrawerOpen(true)}>
                      高级筛选 {filters.length > 0 && <Tag>{filters.length}</Tag>}
                    </Button>
                    {filters.length > 0 && (
                      <Button onClick={clearFilters}>清除筛选</Button>
                    )}
                  </Space>
                  
                  <AntTable
                    columns={tableColumns}
                    dataSource={tableData}
                    pagination={{
                      current: currentPage,
                      pageSize: pageSize,
                      total: totalRecords,
                      showSizeChanger: true,
                      showQuickJumper: true,
                      showTotal: (total) => `共 ${total} 条`,
                      pageSizeOptions: ['10', '20', '50', '100'],
                      onChange: (page, size) => {
                        setCurrentPage(page);
                        setPageSize(size);
                        loadRecords(page, size);
                      }
                    }}
                    scroll={{ x: 'max-content' }}
                  />
                </>
              ) : (
                <div className="form-container">
                  <Form form={recordForm} layout="vertical" onFinish={handleAddRecord} onValuesChange={(_changed, all) => setFormValues(all)}>
                    {fields.map(field => {
                      const fieldState = computeFieldState(field, formValues);
                      if (!fieldState.visible) return null;
                      
                      // 构建验证规则
                      const rules: any[] = [];
                      
                      // 必填规则（支持联动动态设置）
                      if (fieldState.required) {
                        rules.push({ required: true, message: `请输入${field.name}` });
                      }
                      
                      return (
                        <Form.Item
                          key={field.id}
                          name={field.name}
                          label={field.name}
                          rules={rules}
                        >
                          {field.type === 'text' && <Input />}
                          {field.type === 'number' && <InputNumber style={{ width: '100%' }} />}
                          {field.type === 'date' && <DatePicker style={{ width: '100%' }} />}
                          {field.type === 'single_select' && (
                            <Select options={JSON.parse(field.options || '[]').map((o: any) => ({ value: o, label: o }))} />
                          )}
                          {field.type === 'multi_select' && (
                            <Select mode="multiple" options={JSON.parse(field.options || '[]').map((o: any) => ({ value: o, label: o }))} />
                          )}
                          {field.type === 'image' && (
                            <Upload
                              name="file"
                              action="/api/upload/image"
                              listType="picture-card"
                              maxCount={1}
                              accept="image/png,image/jpeg,image/gif,image/webp"
                              beforeUpload={(file) => {
                                const isImage = file.type.startsWith('image/');
                                if (!isImage) {
                                  message.error('只能上传图片文件！');
                                  return Upload.LIST_IGNORE;
                                }
                                const isLt50M = file.size / 1024 / 1024 < 50;
                                if (!isLt50M) {
                                  message.error('图片大小不能超过 50MB！');
                                  return Upload.LIST_IGNORE;
                                }
                                return true;
                              }}
                              onChange={(info) => {
                                if (info.file.status === 'done') {
                                  recordForm.setFieldValue(field.name, { url: info.file.response.url });
                                }
                              }}
                            >
                              <PlusOutlined />
                            </Upload>
                          )}
                          {field.type === 'voice' && (
                            <Upload
                              name="file"
                              action="/api/upload/voice"
                              accept="audio/*"
                              maxCount={1}
                              beforeUpload={(file) => {
                                const isAudio = file.type.startsWith('audio/');
                                if (!isAudio) {
                                  message.error('只能上传音频文件！');
                                  return Upload.LIST_IGNORE;
                                }
                                const isLt50M = file.size / 1024 / 1024 < 50;
                                if (!isLt50M) {
                                  message.error('音频大小不能超过 50MB！');
                                  return Upload.LIST_IGNORE;
                                }
                                return true;
                              }}
                              onChange={(info) => {
                                if (info.file.status === 'done') {
                                  recordForm.setFieldValue(field.name, { url: info.file.response.url });
                                }
                              }}
                            >
                              <Button icon={<PlusOutlined />}>上传语音</Button>
                            </Upload>
                          )}
                        </Form.Item>
                      );
                    })}
                    <Form.Item>
                      <Button type="primary" htmlType="submit">提交</Button>
                    </Form.Item>
                  </Form>
                </div>
              )}
            </div>

            <div style={{ padding: '16px 24px', borderTop: '1px solid #E5E6EB' }}>
              <h3 style={{ marginBottom: 12 }}>填表任务</h3>
              <AntTable columns={taskColumns} dataSource={tasks} pagination={false} size="small" />
            </div>

            {/* 生成的链接显示 */}
            {generatedLink && (
              <Modal 
                title="填表链接已生成" 
                open={!!generatedLink} 
                onCancel={() => setGeneratedLink('')}
                footer={null}
                width={500}
              >
                <div>
                  <p style={{ marginBottom: 8 }}>分享链接：</p>
                  <Input 
                    value={generatedLink} 
                    readOnly 
                    addonBefore={<LinkOutlined />}
                    addonAfter={
                      <Button 
                        type="link" 
                        icon={<CopyOutlined />}
                        onClick={() => {
                          navigator.clipboard.writeText(generatedLink);
                          message.success('链接已复制');
                        }}
                      >
                        复制
                      </Button>
                    }
                  />
                  <p style={{ marginTop: 12, color: '#999', fontSize: 13 }}>
                    将此链接发送给移动端用户即可填表
                  </p>
                </div>
              </Modal>
            )}
          </Card>
        )}

        {!currentTable && tables.length > 0 && (
          <Card>
            <p style={{ textAlign: 'center', color: '#999' }}>请选择一个表格</p>
          </Card>
        )}

        {!currentTable && tables.length === 0 && (
          <Card>
            <p style={{ textAlign: 'center', color: '#999' }}>暂无表格，点击右上角新建</p>
          </Card>
        )}
      </div>

      <Modal title="新建表格" open={isCreateModalOpen} onCancel={() => setIsCreateModalOpen(false)} footer={null}>
        <Form form={createForm} layout="vertical" onFinish={handleCreateTable}>
          <Form.Item name="name" label="表格名称" rules={[{ required: true }]}>
            <Input placeholder="请输入表格名称" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit">创建</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="添加字段" open={isAddFieldModalOpen} onCancel={() => setIsAddFieldModalOpen(false)} footer={null} width={600}>
        <Form form={addFieldForm} layout="vertical" onFinish={handleAddField}>
          <Form.Item name="name" label="字段名称" rules={[{ required: true }]}>
            <Input placeholder="请输入字段名称" />
          </Form.Item>
          <Form.Item name="type" label="字段类型" rules={[{ required: true }]}>
            <Select options={FIELD_TYPES} />
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(prev, curr) => prev.type !== curr.type}>
            {({ getFieldValue }) =>
              ['single_select', 'multi_select'].includes(getFieldValue('type')) ? (
                <Form.Item 
                  name="options" 
                  label="选项 (JSON 数组)" 
                  extra='例如：["选项 1", "选项 2"]'
                  rules={[{ required: true, message: '请输入选项' }]}
                >
                  <Input.TextArea rows={3} placeholder='["选项 1", "选项 2"]' />
                </Form.Item>
              ) : null
            }
          </Form.Item>
          <Form.Item 
            name="required" 
            label="是否必填" 
            valuePropName="value"
            initialValue={0}
          >
            <Select>
              <Select.Option value={0}>非必填</Select.Option>
              <Select.Option value={1}>必填</Select.Option>
            </Select>
          </Form.Item>
          
          <ValidationConfig />
          
          <Form.Item>
            <Button type="primary" htmlType="submit">添加</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="编辑字段" open={isEditFieldModalOpen} onCancel={() => setIsEditFieldModalOpen(false)} footer={null} width={600}>
        <Form form={editFieldForm} layout="vertical" onFinish={handleUpdateField}>
          <Form.Item name="name" label="字段名称">
            <Input placeholder="字段名称创建后不可修改" disabled />
          </Form.Item>
          <Form.Item name="type" label="字段类型" rules={[{ required: true }]}>
            <Select options={FIELD_TYPES} disabled />
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(prev, curr) => prev.type !== curr.type}>
            {({ getFieldValue }) =>
              ['single_select', 'multi_select'].includes(getFieldValue('type')) ? (
                <Form.Item 
                  name="options" 
                  label="选项 (JSON 数组)" 
                  extra='例如：["选项 1", "选项 2"]'
                  rules={[{ required: true, message: '请输入选项' }]}
                >
                  <Input.TextArea rows={3} placeholder='["选项 1", "选项 2"]' />
                </Form.Item>
              ) : null
            }
          </Form.Item>
          <Form.Item 
            name="required" 
            label="是否必填" 
            valuePropName="value"
          >
            <Select>
              <Select.Option value={0}>非必填</Select.Option>
              <Select.Option value={1}>必填</Select.Option>
            </Select>
          </Form.Item>
          
          <ValidationConfig />
          
          <Divider />
          
          <RulesConfig fields={fields} currentFieldId={editingField?.id} />
          
          <Form.Item>
            <Button type="primary" htmlType="submit">更新</Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="创建填表任务" open={isTaskModalOpen} onCancel={() => setIsTaskModalOpen(false)} footer={null}>
        <Form form={taskForm} layout="vertical" onFinish={handleCreateTask}>
          <Form.Item name="name" label="任务名称" rules={[{ required: true }]}>
            <Input placeholder="例如：2 月用户反馈收集" />
          </Form.Item>
          <Form.Item name="expireDays" label="过期天数" tooltip="留空表示永不过期">
            <InputNumber min={1} placeholder="例如：7" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit">创建</Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* 高级筛选抽屉 */}
      <Drawer
        title="高级筛选"
        placement="right"
        width={600}
        open={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        extra={
          <Space>
            <Button onClick={clearFilters}>清除</Button>
            <Button type="primary" onClick={applyFilters}>确定</Button>
          </Space>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filters.map((filter, index) => (
            <Card key={index} size="small">
              <Space direction="vertical" style={{ width: '100%' }}>
                <Space style={{ width: '100%' }}>
                  <span style={{ minWidth: 30 }}>条件{index + 1}</span>
                  <Select
                    value={filter.field}
                    onChange={val => {
                      const newFilters = [...filters];
                      newFilters[index] = { ...filter, field: val };
                      setFilters(newFilters);
                    }}
                    style={{ flex: 1, minWidth: 150 }}
                    placeholder="选择字段"
                    options={fields.map(f => ({ label: f.name, value: f.name }))}
                  />
                  <Select
                    value={filter.operator}
                    onChange={val => {
                      const newFilters = [...filters];
                      newFilters[index] = { ...filter, operator: val };
                      setFilters(newFilters);
                    }}
                    style={{ width: 130 }}
                    placeholder="操作符"
                    options={FILTER_OPERATORS}
                  />
                  <Button type="text" danger icon={<DeleteOutlined />} onClick={() => {
                    setFilters(filters.filter((_, i) => i !== index));
                  }} />
                </Space>
                {!['isEmpty', 'isNotEmpty'].includes(filter.operator) && (
                  <Input
                    value={filter.value}
                    onChange={e => {
                      const newFilters = [...filters];
                      newFilters[index] = { ...filter, value: e.target.value };
                      setFilters(newFilters);
                    }}
                    placeholder="输入值"
                  />
                )}
              </Space>
            </Card>
          ))}
          <Button
            type="dashed"
            onClick={() => setFilters([...filters, { field: '', operator: 'contains', value: '' }])}
            block
            icon={<PlusOutlined />}
          >
            添加条件
          </Button>
        </div>
        
        <Divider />
        
        <Form.Item label="条件关系" tooltip="多个条件之间的逻辑关系">
          <Select 
            value={filterLogic}
            onChange={val => setFilterLogic(val)}
          >
            <Select.Option value="AND">AND (且) - 所有条件都要满足</Select.Option>
            <Select.Option value="OR">OR (或) - 满足任一条件即可</Select.Option>
          </Select>
        </Form.Item>
      </Drawer>

      <Modal title="编辑记录" open={isEditRecordModalOpen} onCancel={() => { setIsEditRecordModalOpen(false); setEditFormValues({}); }} footer={null}>
        <Form form={editRecordForm} layout="vertical" onFinish={handleUpdateRecord} onValuesChange={(_changed, all) => setEditFormValues(all)}>
          {fields.map(field => {
            const fieldState = computeFieldState(field, editFormValues);
            if (!fieldState.visible) return null;
            
            // 构建验证规则
            const rules: any[] = [];
            
            // 必填规则
            if (fieldState.required) {
              rules.push({ required: true, message: `请输入${field.name}` });
            }
            
            return (
              <Form.Item 
                key={field.id} 
                name={field.name} 
                label={field.name}
                rules={rules}
              >
                {field.type === 'text' && <Input />}
                {field.type === 'number' && <InputNumber style={{ width: '100%' }} />}
                {field.type === 'date' && <DatePicker style={{ width: '100%' }} />}
                {field.type === 'single_select' && (
                  <Select options={JSON.parse(field.options || '[]').map((o: any) => ({ value: o, label: o }))} />
                )}
                {field.type === 'multi_select' && (
                  <Select mode="multiple" options={JSON.parse(field.options || '[]').map((o: any) => ({ value: o, label: o }))} />
                )}
                {field.type === 'image' && (
                  <Upload
                    name="file"
                    action="/api/upload/image"
                    listType="picture-card"
                    maxCount={1}
                    accept="image/png,image/jpeg,image/gif,image/webp"
                    beforeUpload={(file) => {
                      const isImage = file.type.startsWith('image/');
                      if (!isImage) {
                        message.error('只能上传图片文件！');
                        return Upload.LIST_IGNORE;
                      }
                      const isLt50M = file.size / 1024 / 1024 < 50;
                      if (!isLt50M) {
                        message.error('图片大小不能超过 50MB！');
                        return Upload.LIST_IGNORE;
                      }
                      return true;
                    }}
                    onChange={(info) => {
                      if (info.file.status === 'done') {
                        editRecordForm.setFieldValue(field.name, { url: info.file.response.url });
                      }
                    }}
                  >
                    <PlusOutlined />
                  </Upload>
                )}
                {field.type === 'voice' && (
                  <Upload
                    name="file"
                    action="/api/upload/voice"
                    accept="audio/*"
                    maxCount={1}
                    beforeUpload={(file) => {
                      const isAudio = file.type.startsWith('audio/');
                      if (!isAudio) {
                        message.error('只能上传音频文件！');
                        return Upload.LIST_IGNORE;
                      }
                      const isLt50M = file.size / 1024 / 1024 < 50;
                      if (!isLt50M) {
                        message.error('音频大小不能超过 50MB！');
                        return Upload.LIST_IGNORE;
                      }
                      return true;
                    }}
                    onChange={(info) => {
                      if (info.file.status === 'done') {
                        editRecordForm.setFieldValue(field.name, { url: info.file.response.url });
                      }
                    }}
                  >
                    <Button icon={<PlusOutlined />}>上传语音</Button>
                  </Upload>
                )}
              </Form.Item>
            )
          })}
          <Form.Item>
            <Button type="primary" htmlType="submit">更新</Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default App;
