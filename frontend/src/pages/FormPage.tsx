import { useEffect, useState, useMemo } from 'react';
import { Button, Form, Input, InputNumber, Select, DatePicker, message, Card, Spin, Upload } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useParams } from 'react-router-dom';
import axios from 'axios';

interface Condition {
  fieldId: string;
  operator: string;
  value?: string;
}

interface FieldRules {
  action: 'show' | 'hide' | 'required' | 'optional';
  conditions: Condition[];
}

interface Field {
  id: string;
  name: string;
  type: string;
  options?: string;
  required?: number;
  validation?: string;
  rules?: string;
}

function FormPage() {
  const { shareToken } = useParams<{ shareToken: string }>();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();
  const [fields, setFields] = useState<Field[]>([]);
  const [taskInfo, setTaskInfo] = useState<any>(null);
  const [error, setError] = useState('');
  const [formValues, setFormValues] = useState<any>({});

  // 每次渲染时构建 fieldId -> fieldName 映射
  const fieldIdToName = useMemo(() => {
    const map: Record<string, string> = {};
    fields.forEach(f => { map[f.id] = f.name; });
    return map;
  }, [fields]);

  // 计算单个字段的状态
  const computeFieldState = (field: Field) => {
    if (!field.rules) {
      return { visible: true, required: !!field.required };
    }

    try {
      const rules = JSON.parse(field.rules) as FieldRules;
      
      // 把条件中的 fieldId 转换成 fieldName
      const conditionsWithName = rules.conditions.map(c => ({
        ...c,
        fieldName: fieldIdToName[c.fieldId] || c.fieldId,
      }));

      // 检查是否有任何一个关联字段有值
      const hasAnyValue = conditionsWithName.some((c: Condition & { fieldName: string }) => {
        const value = formValues?.[c.fieldName];
        return value !== undefined && value !== null && value !== '';
      });

      if (!hasAnyValue) {
        return { visible: true, required: !!field.required };
      }

      // 检查所有条件是否满足
      const match = conditionsWithName.every((c: Condition & { fieldName: string }) => {
        const relatedField = formValues?.[c.fieldName];
        const conditionValue = c.value;

        switch (c.operator) {
          case 'equals':
            return String(relatedField) === String(conditionValue);
          case 'notEquals':
            return String(relatedField) !== String(conditionValue);
          case 'contains':
            return String(relatedField || '').includes(conditionValue || '');
          case 'isEmpty':
            return relatedField === undefined || relatedField === null || relatedField === '';
          case 'isNotEmpty':
            return relatedField !== undefined && relatedField !== null && relatedField !== '';
          default:
            return true;
        }
      });

      if (match) {
        return {
          visible: rules.action !== 'hide',
          required: rules.action === 'required',
        };
      }
      
      if (rules.action === 'show') {
        return { visible: false, required: false };
      }
      
      return { visible: true, required: !!field.required };
    } catch (e) {
      console.error('解析规则失败:', e);
      return { visible: true, required: !!field.required };
    }
  };

  // 调试：记录渲染和表单值变化
  useEffect(() => {
    console.log('FormPage 渲染, fields:', fields.length);
  }, [fields]);

  useEffect(() => {
    loadForm();
  }, [shareToken]);

  // 动态设置页面标题
  useEffect(() => {
    if (taskInfo?.name) {
      document.title = `${taskInfo.name} - 多维表格`;
    } else if (loading) {
      document.title = '加载中...';
    } else if (error) {
      document.title = '页面错误';
    }
  }, [taskInfo, loading, error]);

  const loadForm = async () => {
    if (!shareToken) return;
    try {
      const res = await axios.get(`/api/form/${shareToken}`);
      if (res.data.success) {
        setFields(res.data.fields || []);
        setTaskInfo(res.data.task);
      } else {
        setError(res.data.message || '加载失败');
      }
    } catch (e) {
      setError('加载失败，请检查链接是否正确');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (values: any) => {
    if (!taskInfo) return;
    setSubmitting(true);
    try {
      const res = await axios.post(`/api/tasks/${taskInfo.id}/submissions`, {
        data: JSON.stringify(values),
      });
      if (res.data.success) {
        message.success('提交成功！');
        form.resetFields();
      } else {
        message.error(res.data.message || '提交失败');
      }
    } catch (e: any) {
      message.error('提交失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Card style={{ maxWidth: 400, textAlign: 'center' }}>
          <h2 style={{ color: '#ff4d4f' }}>❌ {error}</h2>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#F5F6F7', padding: 24 }}>
      <Card style={{ maxWidth: 600, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <h1 style={{ fontSize: 24, marginBottom: 8 }}>{taskInfo?.name || '在线填表'}</h1>
          {taskInfo?.expireAt && (
            <p style={{ color: '#999', fontSize: 14 }}>
              截止日期：{new Date(taskInfo.expireAt).toLocaleDateString()}
            </p>
          )}
        </div>

        <Form form={form} layout="vertical" onFinish={handleSubmit} onValuesChange={(_changed, all) => setFormValues(all)}>
          {fields.map(field => {
            const fieldState = computeFieldState(field);
            if (!fieldState.visible) return null;
            
            return (
            <Form.Item
              key={field.id}
              name={field.name}
              label={field.name}
              rules={fieldState.required ? [{ required: true, message: `请输入${field.name}` }] : []}
            >
              {field.type === 'text' && <Input placeholder={`请输入${field.name}`} />}
              {field.type === 'number' && <InputNumber style={{ width: '100%' }} placeholder={`请输入${field.name}`} />}
              {field.type === 'date' && <DatePicker style={{ width: '100%' }} />}
              {field.type === 'single_select' && (
                <Select placeholder={`请选择${field.name}`}>
                  {JSON.parse(field.options || '[]').map((o: any) => (
                    <Select.Option key={o} value={o}>{o}</Select.Option>
                  ))}
                </Select>
              )}
              {field.type === 'multi_select' && (
                <Select mode="multiple" placeholder={`请选择${field.name}`}>
                  {JSON.parse(field.options || '[]').map((o: any) => (
                    <Select.Option key={o} value={o}>{o}</Select.Option>
                  ))}
                </Select>
              )}
              {field.type === 'image' && (
                <div>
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
                        form.setFieldValue(field.name, info.file.response.url);
                      }
                    }}
                  >
                    <PlusOutlined />
                  </Upload>
                  <p style={{ fontSize: 12, color: '#999', marginTop: 4 }}>支持 png, jpeg, gif, webp 格式，最大 50MB</p>
                </div>
              )}
              {field.type === 'voice' && (
                <div>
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
                        form.setFieldValue(field.name, info.file.response.url);
                      }
                    }}
                  >
                    <Button icon={<PlusOutlined />}>上传语音</Button>
                  </Upload>
                  <p style={{ fontSize: 12, color: '#999', marginTop: 4 }}>支持 mp3, wav, m4a 等音频格式，最大 50MB</p>
                </div>
              )}
            </Form.Item>
            );
          })}
          <Form.Item>
            <Button type="primary" htmlType="submit" loading={submitting} block size="large">
              提交
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}

export default FormPage;
