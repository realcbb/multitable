import { Form, Input, InputNumber, Select, Space } from 'antd';

// 校验规则类型
const VALIDATION_TYPES = [
  { value: 'none', label: '无校验' },
  { value: 'phone', label: '手机号' },
  { value: 'email', label: '邮箱' },
  { value: 'idCard', label: '身份证' },
  { value: 'url', label: 'URL' },
  { value: 'number', label: '数字范围' },
  { value: 'length', label: '长度限制' },
  { value: 'regex', label: '自定义正则' },
];

export const ValidationConfig: React.FC = () => {
  return (
    <div>
      <Form.Item label="格式校验" tooltip="选择预设校验规则或自定义正则">
        <Space direction="vertical" style={{ width: '100%' }}>
          <Form.Item noStyle shouldUpdate>
            {({ getFieldValue }) => {
              const validationType = getFieldValue(['validation', 'type']) || 'none';
              
              return (
                <>
                  <Form.Item name={['validation', 'type']} label="校验类型">
                    <Select options={VALIDATION_TYPES} />
                  </Form.Item>
                  
                  {validationType === 'number' && (
                    <>
                      <Form.Item name={['validation', 'min']} label="最小值">
                        <InputNumber style={{ width: '100%' }} placeholder="不限制" />
                      </Form.Item>
                      <Form.Item name={['validation', 'max']} label="最大值">
                        <InputNumber style={{ width: '100%' }} placeholder="不限制" />
                      </Form.Item>
                    </>
                  )}
                  
                  {validationType === 'length' && (
                    <>
                      <Form.Item name={['validation', 'minLength']} label="最小长度">
                        <InputNumber style={{ width: '100%' }} placeholder="不限制" />
                      </Form.Item>
                      <Form.Item name={['validation', 'maxLength']} label="最大长度">
                        <InputNumber style={{ width: '100%' }} placeholder="不限制" />
                      </Form.Item>
                    </>
                  )}
                  
                  {validationType === 'regex' && (
                    <Form.Item name={['validation', 'pattern']} label="正则表达式" tooltip="如：^[A-Za-z0-9]+$">
                      <Input placeholder="^[A-Za-z0-9]+$" />
                    </Form.Item>
                  )}
                  
                  {validationType === 'phone' && (
                    <Form.Item label="示例">
                      <Input disabled value="13800138000" />
                    </Form.Item>
                  )}
                  
                  {validationType === 'email' && (
                    <Form.Item label="示例">
                      <Input disabled value="example@email.com" />
                    </Form.Item>
                  )}
                  
                  {validationType === 'idCard' && (
                    <Form.Item label="示例">
                      <Input disabled value="110101199001011234" />
                    </Form.Item>
                  )}
                  
                  {validationType === 'url' && (
                    <Form.Item label="示例">
                      <Input disabled value="https://example.com" />
                    </Form.Item>
                  )}
                </>
              );
            }}
          </Form.Item>
        </Space>
      </Form.Item>
    </div>
  );
};
