import { Form, Input, Select, Space, Button, Divider } from 'antd';
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';

const ACTIONS = [
  { value: 'show', label: '显示此字段' },
  { value: 'hide', label: '隐藏此字段' },
  { value: 'required', label: '设为必填' },
  { value: 'optional', label: '设为非必填' },
];

const OPERATORS = [
  { value: 'equals', label: '等于' },
  { value: 'notEquals', label: '不等于' },
  { value: 'contains', label: '包含' },
  { value: 'isEmpty', label: '为空' },
  { value: 'isNotEmpty', label: '不为空' },
];

interface RulesConfigProps {
  fields: any[];
  currentFieldId: string;
}

export const RulesConfig: React.FC<RulesConfigProps> = ({ fields, currentFieldId }) => {
  return (
    <div>
      <Divider orientation="left">字段联动规则</Divider>
      
      <Form.Item label="满足条件时">
        <Form.Item name={['rules', 'action']} style={{ marginBottom: 0 }}>
          <Select options={ACTIONS} style={{ width: '100%' }} />
        </Form.Item>
      </Form.Item>
      
      <Form.List name={['rules', 'conditions']}>
        {(subFields, { add, remove }) => (
          <>
            {subFields.map(({ key, name, ...restField }) => (
              <Space key={key} style={{ display: 'flex', marginBottom: 8 }} align="baseline">
                <Form.Item 
                  {...restField} 
                  name={[name, 'fieldId']} 
                  rules={[{ required: true }]}
                >
                  <Select style={{ width: 150 }} placeholder="关联字段">
                    {fields
                      .filter(f => f.id !== currentFieldId)
                      .map(f => (
                        <Select.Option key={f.id} value={f.id}>{f.name}</Select.Option>
                      ))}
                  </Select>
                </Form.Item>
                
                <Form.Item 
                  {...restField} 
                  name={[name, 'operator']} 
                  rules={[{ required: true }]}
                >
                  <Select style={{ width: 120 }} options={OPERATORS} />
                </Form.Item>
                
                <Form.Item 
                  {...restField} 
                  name={[name, 'value']}
                >
                  <Input style={{ width: 150 }} placeholder="值" />
                </Form.Item>
                
                <MinusCircleOutlined onClick={() => remove(name)} style={{ color: '#ff4d4f', cursor: 'pointer' }} />
              </Space>
            ))}
            
            <Form.Item>
              <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>
                添加条件
              </Button>
            </Form.Item>
          </>
        )}
      </Form.List>
      
      <p style={{ fontSize: 12, color: '#999' }}>
        示例：当 [省份] = [广东省] 时，[显示/隐藏/必填] 此字段
      </p>
    </div>
  );
};
